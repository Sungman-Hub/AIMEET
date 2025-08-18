import cv2
import numpy as np
from ultralytics import YOLO
import asyncio
import websockets
import json
import base64
import logging
from datetime import datetime
import time
import psutil
import threading
import ssl
import os

# 로깅 설정
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler('cv_server.log', encoding='utf-8')
    ]
)

class CVServer:
    """CV 서버 - 영상 처리 및 YOLO 탐지"""
    
    def __init__(self, host="localhost", port=3000, use_ssl=True):
        self.host = host
        self.port = port
        self.use_ssl = use_ssl
        
        # YOLO 모델 로드
        try:
            self.model = YOLO("model/best.pt").cuda()
            print("[SUCCESS] GPU 모드로 실행됩니다.")
        except:
            self.model = YOLO("model/best.pt")
            print("[WARNING] CPU 모드로 실행됩니다.")
        
        # 기본 통계
        self.total_frames = 0
        self.clients = set()
        
        # 손 탐지 지속 시간 추적
        self.hand_detection_timers = {}
        self.detection_threshold = 2.0  # 2초
        
        # 손 이동 추적
        self.hand_movement_trackers = {}
        self.movement_threshold = 100  # 좌우 이동 감지 임계값
        
        # 두 손 감지 추적
        self.two_hands_trackers = {}
        self.wave_threshold = 3  # 손 흔들기 감지를 위한 프레임 수
        
        # 프레임 스킵
        self.frame_skip = 5
        self.frame_counters = {}
        
        # 성능 통계
        self.performance_stats = {
            "active_connections": 0,
            "total_frames_processed": 0,
            "start_time": time.time()
        }
        
        # 성능 모니터링 시작
        self.start_performance_monitoring()
        
    async def handle_client(self, websocket, path):
        """클라이언트 연결 처리"""
        client_id = f"client_{len(self.clients) + 1}"
        self.clients.add(websocket)
        
        # 성능 통계 업데이트
        self.performance_stats["active_connections"] += 1
        
        print(f"[INFO] 클라이언트 연결됨. 현재 연결 수: {self.performance_stats['active_connections']}")
        print(f"[INFO] 클라이언트 ID: {client_id}")
        print(f"[INFO] 연결 경로: {path}")
        
        # 클라이언트별 초기화
        self.hand_detection_timers[client_id] = {"start_time": None, "detected": False}
        self.hand_movement_trackers[client_id] = {"positions": [], "record_started": False}
        self.two_hands_trackers[client_id] = {"consecutive_frames": 0, "wave_detected": False}
        
        # 클라이언트에게 환영 메시지 전송
        try:
            welcome_message = {
                "type": "welcome",
                "message": "연결이 성공적으로 설정되었습니다.",
                "client_id": client_id,
                "timestamp": datetime.now().isoformat()
            }
            await websocket.send(json.dumps(welcome_message))
        except Exception as e:
            print(f"[ERROR] 환영 메시지 전송 실패: {e}")
        
        try:
            async for message in websocket:
                try:
                    print(f"[DEBUG] 메시지 수신: {message[:100]}...")
                    data = json.loads(message)
                    await self.process_message(websocket, data, client_id)
                except json.JSONDecodeError:
                    print(f"[ERROR] JSON 디코딩 실패: {message[:100]}...")
                except Exception as e:
                    print(f"[ERROR] 메시지 처리 오류: {e}")
                    
        except websockets.exceptions.ConnectionClosed:
            print(f"[INFO] 클라이언트 연결 종료: {client_id}")
        except Exception as e:
            print(f"[ERROR] 클라이언트 처리 오류: {e}")
        finally:
            # 클라이언트 연결 해제 시 정리
            if client_id in self.hand_detection_timers:
                del self.hand_detection_timers[client_id]
            if client_id in self.hand_movement_trackers:
                del self.hand_movement_trackers[client_id]
            self.clients.remove(websocket)
            
            # 성능 통계 업데이트
            self.performance_stats["active_connections"] -= 1
            print(f"[INFO] 클라이언트 연결 해제: {client_id}. 현재 연결 수: {self.performance_stats['active_connections']}")
    
    async def process_message(self, websocket, data, client_id):
        """메시지 처리"""
        message_type = data.get("type")
        
        if message_type == "video_frame":
            await self.process_video_frame(websocket, data, client_id)
        elif message_type == "ping":
            await self.send_pong(websocket)
        elif message_type == "join":
            await self.handle_join(websocket, data, client_id)
        else:
            print(f"[WARNING] 알 수 없는 메시지 타입: {message_type}")
    
    async def handle_join(self, websocket, data, client_id):
        """클라이언트 입장 처리"""
        room_name = data.get("room", "Unknown")
        user_name = data.get("name", "Unknown")
        
        response = {
            "type": "join_ack",
            "client_id": client_id,
            "room": room_name,
            "name": user_name,
            "timestamp": datetime.now().isoformat()
        }
        
        await websocket.send(json.dumps(response))
        print(f"[INFO] 클라이언트 입장: {user_name} (방: {room_name})")
    
    async def process_video_frame(self, websocket, data, client_id):
        """비디오 프레임 처리 및 손 감지"""
        try:
            # 프레임 스킵 적용
            if client_id not in self.frame_counters:
                self.frame_counters[client_id] = 0
            self.frame_counters[client_id] += 1
            
            if self.frame_counters[client_id] % self.frame_skip != 0:
                # 스킵된 프레임은 간단한 응답만
                response = {
                    "type": "detection_result",
                    "timestamp": datetime.now().isoformat(),
                    "detections": [],
                    "total_detections": 0,
                    "frame_count": self.total_frames,
                    "skipped": True
                }
                try:
                    await websocket.send(json.dumps(response))
                except Exception as e:
                    print(f"[ERROR] 응답 전송 실패: {e}")
                return
            
            # Base64 디코딩
            image_data = data.get("image")
            if not image_data:
                print(f"[WARNING] 이미지 데이터가 없습니다.")
                return
            
            try:
                # Base64 데이터 처리
                if ',' in image_data:
                    image_data = image_data.split(',')[1]
                
                image_bytes = base64.b64decode(image_data)
                nparr = np.frombuffer(image_bytes, np.uint8)
                frame = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
                
                if frame is None:
                    print(f"[WARNING] 프레임 디코딩 실패")
                    return
            except Exception as e:
                print(f"[ERROR] 이미지 디코딩 실패: {e}")
                # 에러 응답 전송
                error_response = {
                    "type": "error",
                    "message": "이미지 디코딩 실패",
                    "timestamp": datetime.now().isoformat()
                }
                try:
                    await websocket.send(json.dumps(error_response))
                except:
                    pass
                return
            
            self.total_frames += 1
            
            try:
                # YOLO 손 감지
                results = self.model(frame, verbose=False)
                result = results[0]
                hand_boxes = result.boxes
                
                # 손 감지 결과 처리
                detections = []
                hand_detected = False
                
                if len(hand_boxes) > 0:
                    try:
                        confs = hand_boxes.conf.cpu().numpy()
                        coords = hand_boxes.xyxy.cpu().numpy()
                        
                        for i, (conf, coord) in enumerate(zip(confs, coords)):
                            x1, y1, x2, y2 = map(int, coord)
                            
                            if conf > 0.5:  # 신뢰도 50% 이상
                                detection = {
                                    "id": i,
                                    "confidence": float(conf),
                                    "bbox": {"x1": x1, "y1": y1, "x2": x2, "y2": y2}
                                }
                                detections.append(detection)
                                hand_detected = True
                    except Exception as e:
                        print(f"[ERROR] 감지 결과 처리 오류: {e}")
                        # 감지 결과 처리 오류 발생 시 빈 결과 반환
                        detections = []
                        hand_detected = False
            except Exception as e:
                print(f"[ERROR] YOLO 모델 처리 오류: {e}")
                # 오류 발생 시 빈 결과 반환
                detections = []
                hand_detected = False
            
            # 손 탐지 지속 시간 확인
            current_time = datetime.now()
            room_name = data.get("room", "Unknown")
            client_name = data.get("name", "Unknown")
            
            # 두 손 감지 처리
            if len(detections) >= 2:
                # 두 손이 감지된 경우
                self.two_hands_trackers[client_id]["consecutive_frames"] += 1
                
                if (self.two_hands_trackers[client_id]["consecutive_frames"] >= self.wave_threshold and
                    not self.two_hands_trackers[client_id]["wave_detected"]):
                    self.two_hands_trackers[client_id]["wave_detected"] = True
                    formatted_time = current_time.strftime("%Y-%m-%d %H:%M:%S")
                    print(f"[Two Hands Wave] room: {room_name}, name: {client_name}, time: {formatted_time}")
                    
                    # 회의 퇴장 명령 전송
                    leave_command = {
                        "type": "leave_meeting",
                        "event": "two_hands_wave",
                        "message": "두 손을 흔들어서 회의에서 퇴장합니다",
                        "room": room_name,
                        "name": client_name,
                        "timestamp": formatted_time
                    }
                    await websocket.send(json.dumps(leave_command))
            
            elif len(detections) == 1:
                # 한 손만 감지된 경우
                bbox = detections[0]["bbox"]
                center_x = (bbox["x1"] + bbox["x2"]) // 2
                center_y = (bbox["y1"] + bbox["y2"]) // 2
                
                # 손 이동 추적 (왼쪽에서 오른쪽으로 swipe)
                self.hand_movement_trackers[client_id]["positions"].append({
                    "x": center_x,
                    "y": center_y,
                    "timestamp": current_time
                })
                
                # 최근 10개 위치만 유지
                if len(self.hand_movement_trackers[client_id]["positions"]) > 10:
                    self.hand_movement_trackers[client_id]["positions"].pop(0)
                
                # 왼쪽에서 오른쪽으로의 이동 확인 (녹음 시작)
                if len(self.hand_movement_trackers[client_id]["positions"]) >= 3:
                    positions = self.hand_movement_trackers[client_id]["positions"]
                    first_pos = positions[0]
                    last_pos = positions[-1]
                    x_movement = last_pos["x"] - first_pos["x"]
                    
                    if (x_movement > self.movement_threshold and 
                        not self.hand_movement_trackers[client_id]["record_started"]):
                        self.hand_movement_trackers[client_id]["record_started"] = True
                        formatted_time = current_time.strftime("%Y-%m-%d %H:%M:%S")
                        print(f"[Record Start] room: {room_name}, name: {client_name}, time: {formatted_time}")
                        
                        # 녹음 시작 명령 전송
                        record_command = {
                            "type": "record_start",
                            "event": "hand_swipe",
                            "message": "손을 왼쪽에서 오른쪽으로 움직여서 녹음을 시작합니다",
                            "room": room_name,
                            "name": client_name,
                            "timestamp": formatted_time
                        }
                        await websocket.send(json.dumps(record_command))
                
                # 한 손 들기 지속 시간 체크 (발언권 요청)
                if self.hand_detection_timers[client_id]["start_time"] is None:
                    self.hand_detection_timers[client_id]["start_time"] = current_time
                    self.hand_detection_timers[client_id]["detected"] = False
                else:
                    elapsed_time = (current_time - self.hand_detection_timers[client_id]["start_time"]).total_seconds()
                    
                    if elapsed_time >= self.detection_threshold and not self.hand_detection_timers[client_id]["detected"]:
                        self.hand_detection_timers[client_id]["detected"] = True
                        formatted_time = current_time.strftime("%Y-%m-%d %H:%M:%S")
                        print(f"[Hand Raised] room: {room_name}, name: {client_name}, time: {formatted_time}")
                        
                        # 발언권 요청 명령 전송
                        request_command = {
                            "type": "request_speak",
                            "event": "hand_raised",
                            "message": "손을 2초간 들어서 발언권을 요청합니다",
                            "room": room_name,
                            "name": client_name,
                            "timestamp": formatted_time
                        }
                        await websocket.send(json.dumps(request_command))
            
            else:
                # 손이 감지되지 않은 경우 모든 상태 리셋
                self.hand_detection_timers[client_id]["start_time"] = None
                self.hand_detection_timers[client_id]["detected"] = False
                self.hand_movement_trackers[client_id]["positions"] = []
                self.hand_movement_trackers[client_id]["record_started"] = False
                self.two_hands_trackers[client_id]["consecutive_frames"] = 0
                self.two_hands_trackers[client_id]["wave_detected"] = False
            
            # 성능 통계 업데이트
            self.performance_stats["total_frames_processed"] += 1
            
            # 결과 전송
            response = {
                "type": "detection_result",
                "timestamp": datetime.now().isoformat(),
                "detections": detections,
                "total_detections": len(detections),
                "frame_count": self.total_frames,
                "skipped": False
            }
            
            try:
                await websocket.send(json.dumps(response))
            except websockets.exceptions.ConnectionClosed as e:
                print(f"[INFO] 연결이 종료되어 응답을 전송할 수 없습니다: {e}")
                return
            except Exception as e:
                print(f"[ERROR] 응답 전송 오류: {e}")
                return
                
        except Exception as e:
            print(f"[ERROR] 프레임 처리 오류: {e}")
            # 오류 발생 시 오류 응답 전송
            try:
                error_response = {
                    "type": "error",
                    "message": "프레임 처리 오류",
                    "timestamp": datetime.now().isoformat()
                }
                await websocket.send(json.dumps(error_response))
            except:
                # 연결이 이미 끊긴 경우 무시
                pass
    
    def start_performance_monitoring(self):
        """성능 모니터링 스레드 시작"""
        def monitor_performance():
            while True:
                try:
                    # CPU 사용량
                    cpu_percent = psutil.cpu_percent(interval=1)
                    
                    # 메모리 사용량
                    memory = psutil.virtual_memory()
                    
                    # 주기적 리포트 (100프레임마다)
                    if self.performance_stats["total_frames_processed"] % 1000 == 0:
                        uptime = time.time() - self.performance_stats["start_time"]
                        print(f"\n📊 성능 리포트:")
                        print(f"🕒 서버 가동 시간: {uptime:.1f}초")
                        print(f"👥 활성 연결 수: {self.performance_stats['active_connections']}")
                        print(f"📹 총 처리 프레임: {self.performance_stats['total_frames_processed']}")
                        print(f"🖥️  CPU 사용량: {cpu_percent:.1f}%")
                        print(f"💾 메모리 사용량: {memory.percent:.1f}%\n")
                    
                    time.sleep(5)
                    
                except Exception as e:
                    print(f"[ERROR] 성능 모니터링 오류: {e}")
                    time.sleep(5)
        
        monitor_thread = threading.Thread(target=monitor_performance, daemon=True)
        monitor_thread.start()
    
    async def send_pong(self, websocket):
        """Pong 응답 전송"""
        response = {
            "type": "pong",
            "timestamp": datetime.now().isoformat()
        }
        try:
            await websocket.send(json.dumps(response))
        except Exception as e:
            print(f"[WARNING] Pong 응답 전송 실패: {e}")
    
    async def start_server(self):
        """서버 시작"""
        protocol = "wss" if self.use_ssl else "ws"
        print(f"[START] CV 서버를 시작합니다... (포트: {self.port}, 프로토콜: {protocol})")
        print(f"[INFO] 서버 주소: {protocol}://{self.host}:{self.port}")
        print(f"[INFO] 대기 중인 연결...")
        
        # WebSocket 서버 옵션 설정
        max_size = 10 * 1024 * 1024  # 10MB 최대 메시지 크기
        max_queue = 32  # 최대 메시지 큐 크기
        
        # CORS 헤더 추가
        async def cors_handler(websocket, path):
            # CORS 헤더 설정
            if hasattr(websocket, 'request_headers'):
                origin = websocket.request_headers.get('Origin')
                if origin:
                    print(f"[INFO] 클라이언트 Origin: {origin}")
            
            await self.handle_client(websocket, path)
        
        if self.use_ssl:
            try:
                # SSL 컨텍스트 생성
                ssl_context = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
                
                # 인증서 파일 확인
                cert_file = "cert.pem"
                key_file = "key.pem"
                
                if os.path.exists(cert_file) and os.path.exists(key_file):
                    ssl_context.load_cert_chain(certfile=cert_file, keyfile=key_file)
                    print(f"[INFO] SSL 인증서 로드됨: {cert_file}, {key_file}")
                else:
                    print(f"[WARNING] SSL 인증서 파일이 없습니다. 자체 서명 인증서를 생성합니다.")
                    # 자체 서명 인증서 생성
                    self.create_self_signed_cert()
                    ssl_context.load_cert_chain(certfile=cert_file, keyfile=key_file)
                
                server = await websockets.serve(
                    cors_handler,
                    self.host,
                    self.port,
                    ssl=ssl_context,
                    max_size=max_size,
                    max_queue=max_queue,
                    ping_interval=30,  # 30초마다 핑 전송
                    ping_timeout=10    # 10초 내 응답 없으면 연결 종료
                )
                print(f"[SUCCESS] WSS 서버가 시작되었습니다. wss://{self.host}:{self.port}")
                
            except Exception as e:
                print(f"[ERROR] SSL 서버 시작 실패: {e}")
                print("[INFO] HTTP 서버로 대체합니다.")
                server = await websockets.serve(
                    cors_handler,
                    self.host,
                    self.port,
                    max_size=max_size,
                    max_queue=max_queue,
                    ping_interval=30,  # 30초마다 핑 전송
                    ping_timeout=10    # 10초 내 응답 없으면 연결 종료
                )
        else:
            server = await websockets.serve(
                cors_handler,
                self.host,
                self.port,
                max_size=max_size,
                max_queue=max_queue,
                ping_interval=30,  # 30초마다 핑 전송
                ping_timeout=10    # 10초 내 응답 없으면 연결 종료
            )
        
        print(f"[SUCCESS] 서버가 시작되었습니다. {protocol}://{self.host}:{self.port}")
        print(f"[INFO] 지원 기능:")
        print(f"  - WebSocket: Base64 인코딩된 이미지 처리")
        print(f"  - 손 감지: 2초 지속 감지")
        print(f"  - 이동 감지: 왼쪽→오른쪽 이동 감지")
        print(f"  - 성능 모니터링: CPU, 메모리, 처리 프레임 수")
        print(f"[INFO] 클라이언트 연결 대기 중...")
        
        await server.wait_closed()

    def create_self_signed_cert(self):
        """자체 서명 인증서 생성"""
        try:
            import subprocess
            import sys
            
            # OpenSSL 명령어로 자체 서명 인증서 생성
            cmd = [
                "openssl", "req", "-x509", "-newkey", "rsa:4096",
                "-keyout", "key.pem", "-out", "cert.pem",
                "-days", "365", "-nodes", "-subj", "/CN=localhost"
            ]
            
            result = subprocess.run(cmd, capture_output=True, text=True)
            
            if result.returncode == 0:
                print("[SUCCESS] 자체 서명 인증서가 생성되었습니다.")
            else:
                print(f"[ERROR] 인증서 생성 실패: {result.stderr}")
                # 대안: 간단한 인증서 생성
                self.create_simple_cert()
                
        except Exception as e:
            print(f"[ERROR] OpenSSL 명령어 실행 실패: {e}")
            # 대안: 간단한 인증서 생성
            self.create_simple_cert()
    
    def create_simple_cert(self):
        """간단한 자체 서명 인증서 생성 (OpenSSL 없이)"""
        try:
            from cryptography import x509
            from cryptography.x509.oid import NameOID
            from cryptography.hazmat.primitives import hashes, serialization
            from cryptography.hazmat.primitives.asymmetric import rsa
            from datetime import datetime, timedelta
            
            # 개인키 생성
            private_key = rsa.generate_private_key(
                public_exponent=65537,
                key_size=2048,
            )
            
            # 인증서 생성
            subject = issuer = x509.Name([
                x509.NameAttribute(NameOID.COMMON_NAME, u"localhost"),
            ])
            
            cert = x509.CertificateBuilder().subject_name(
                subject
            ).issuer_name(
                issuer
            ).public_key(
                private_key.public_key()
            ).serial_number(
                x509.random_serial_number()
            ).not_valid_before(
                datetime.utcnow()
            ).not_valid_after(
                datetime.utcnow() + timedelta(days=365)
            ).sign(private_key, hashes.SHA256())
            
            # 파일로 저장
            with open("key.pem", "wb") as f:
                f.write(private_key.private_bytes(
                    encoding=serialization.Encoding.PEM,
                    format=serialization.PrivateFormat.PKCS8,
                    encryption_algorithm=serialization.NoEncryption()
                ))
            
            with open("cert.pem", "wb") as f:
                f.write(cert.public_bytes(serialization.Encoding.PEM))
            
            print("[SUCCESS] 간단한 자체 서명 인증서가 생성되었습니다.")
            
        except ImportError:
            print("[ERROR] cryptography 라이브러리가 설치되지 않았습니다.")
            print("[INFO] pip install cryptography 명령어로 설치하세요.")
            # 최후의 대안: 빈 파일 생성 (실제로는 작동하지 않음)
            with open("key.pem", "w") as f:
                f.write("")
            with open("cert.pem", "w") as f:
                f.write("")
            print("[WARNING] 빈 인증서 파일을 생성했습니다. SSL 연결이 작동하지 않을 수 있습니다.")

async def main():
    """메인 함수"""
    print("=" * 60)
    print("CV 서버 - 영상 처리 및 YOLO 탐지")
    print("=" * 60)
    
    # 서버 설정
    host = "0.0.0.0"  # 모든 IP에서 접근 가능
    port = 3000
    use_ssl = False  # 개발 환경에서는 SSL 없이 실행
    
    # 서버 생성 및 시작
    server = CVServer(host, port, use_ssl)
    await server.start_server()

if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        print("\n[STOP] 서버를 종료합니다...")
    except Exception as e:
        print(f"[ERROR] 서버 오류: {e}")
