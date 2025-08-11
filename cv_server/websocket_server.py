import asyncio
import websockets
import ssl
import os
import json
from datetime import datetime
from motion_detector import MotionDetector

class WebSocketServer:
    def __init__(self, host="0.0.0.0", port=3000, use_ssl=False):
        self.host = host
        self.port = port
        self.use_ssl = use_ssl
        self.clients = set()
        self.motion_detector = MotionDetector()

    async def handle_client(self, websocket):
        """클라이언트 연결 처리"""
        client_id = f"client_{len(self.clients) + 1}"
        self.clients.add(websocket)
        
        print(f"[INFO] 클라이언트 연결됨. 현재 연결 수: {len(self.clients)}")
        print(f"[INFO] 클라이언트 ID: {client_id}")
        
        # 연결 정보 출력
        try:
            request_headers = getattr(websocket, 'request_headers', {})
            origin = request_headers.get('Origin', 'Unknown')
            print(f"[INFO] 클라이언트 Origin: {origin}")
        except Exception as e:
            print(f"[WARNING] 헤더 정보 읽기 실패: {e}")
        
        try:
            # 클라이언트 초기화
            self.motion_detector.initialize_client(client_id)
            await self.send_welcome_message(websocket, client_id)
            
            # 메시지 처리 루프
            async for message in websocket:
                try:
                    data = json.loads(message)
                    await self.process_message(websocket, data, client_id)
                except json.JSONDecodeError:
                    print(f"[ERROR] JSON 디코딩 실패: {message[:100]}...")
                except Exception as e:
                    print(f"[ERROR] 메시지 처리 오류: {e}")
                    
        except websockets.exceptions.ConnectionClosed:
            print(f"[INFO] 클라이언트 연결 종료: {client_id}")
        finally:
            # 클라이언트 정리
            self.motion_detector.cleanup_client(client_id)
            self.clients.remove(websocket)
            print(f"[INFO] 클라이언트 연결 해제: {client_id}. 현재 연결 수: {len(self.clients)}")

    async def process_message(self, websocket, data, client_id):
        """메시지 타입에 따른 처리"""
        message_type = data.get("type")
        
        if message_type == "video_frame":
            await self.process_video_frame(websocket, data, client_id)
        elif message_type == "ping":
            await self.send_pong(websocket)
        elif message_type == "join":
            await self.handle_join(websocket, data, client_id)
        else:
            print(f"[WARNING] 알 수 없는 메시지 타입: {message_type}")

    async def process_video_frame(self, websocket, data, client_id):
        """비디오 프레임 처리"""
        try:
            # 프레임 처리 및 모션 감지
            detection_result = await self.motion_detector.process_frame(data, client_id)
            
            if detection_result:
                # 감지된 모션에 따른 명령 전송
                await self.send_motion_command(websocket, detection_result)
                
        except Exception as e:
            print(f"[ERROR] 프레임 처리 오류: {e}")
            await self.send_error_message(websocket, "프레임 처리 오류")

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

    async def send_welcome_message(self, websocket, client_id):
        """환영 메시지 전송"""
        try:
            message = {
                "type": "welcome",
                "message": "연결이 성공적으로 설정되었습니다.",
                "client_id": client_id,
                "timestamp": datetime.now().isoformat()
            }
            await websocket.send(json.dumps(message))
        except Exception as e:
            print(f"[ERROR] 환영 메시지 전송 실패: {e}")

    async def send_pong(self, websocket):
        """Pong 응답 전송"""
        try:
            response = {
                "type": "pong",
                "timestamp": datetime.now().isoformat()
            }
            await websocket.send(json.dumps(response))
        except Exception as e:
            print(f"[WARNING] Pong 응답 전송 실패: {e}")

    async def send_motion_command(self, websocket, detection_result):
        """모션 감지 결과에 따른 명령 전송"""
        try:
            await websocket.send(json.dumps(detection_result))
        except Exception as e:
            print(f"[ERROR] 모션 명령 전송 실패: {e}")

    async def send_error_message(self, websocket, error_message):
        """에러 메시지 전송"""
        try:
            response = {
                "type": "error",
                "message": error_message,
                "timestamp": datetime.now().isoformat()
            }
            await websocket.send(json.dumps(response))
        except Exception as e:
            print(f"[ERROR] 에러 메시지 전송 실패: {e}")

    async def start(self):
        """서버 시작"""
        print(f"[START] CV 서버를 시작합니다... (포트: {self.port})")
        
        # WebSocket 서버 옵션 설정
        server_options = {
            "max_size": 10 * 1024 * 1024,  # 10MB 최대 메시지 크기
            "max_queue": 32,  # 최대 메시지 큐 크기
            "ping_interval": 30,  # 30초마다 핑 전송
            "ping_timeout": 10    # 10초 내 응답 없으면 연결 종료
        }
        
        if self.use_ssl:
            ssl_context = self.setup_ssl()
            if ssl_context:
                server_options["ssl"] = ssl_context
        
        try:
            server = await websockets.serve(
                self.handle_client,
                self.host,
                self.port,
                **server_options
            )
            
            print(f"[SUCCESS] 서버가 시작되었습니다. {'wss' if self.use_ssl else 'ws'}://{self.host}:{self.port}")
            await server.wait_closed()
            
        except Exception as e:
            print(f"[ERROR] 서버 시작 실패: {e}")

    def setup_ssl(self):
        """SSL 설정"""
        try:
            ssl_context = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
            cert_file = "cert.pem"
            key_file = "key.pem"
            
            if not (os.path.exists(cert_file) and os.path.exists(key_file)):
                print("[WARNING] SSL 인증서 파일이 없습니다. 자체 서명 인증서를 생성합니다.")
                self.create_self_signed_cert()
                
            ssl_context.load_cert_chain(certfile=cert_file, keyfile=key_file)
            print(f"[INFO] SSL 인증서 로드됨: {cert_file}, {key_file}")
            return ssl_context
            
        except Exception as e:
            print(f"[ERROR] SSL 설정 실패: {e}")
            return None
            
    def create_self_signed_cert(self):
        """자체 서명 인증서 생성"""
        try:
            import subprocess
            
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
                
        except Exception as e:
            print(f"[ERROR] OpenSSL 명령어 실행 실패: {e}")

