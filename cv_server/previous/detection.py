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

# 로깅 설정
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler('hand_detection_simple.log', encoding='utf-8')
    ]
)

class SimpleHandDetectionServer:
    """간소화된 손 감지 서버"""
    
    def __init__(self, host="localhost", port=8080):
        self.host = host
        self.port = port
        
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
        self.movement_threshold = 100
        
        # 프레임 스킵
        self.frame_skip = 5
        self.frame_counters = {}
        
        # 성능 통계 (간소화)
        self.performance_stats = {
            "active_connections": 0,
            "total_frames_processed": 0,
            "start_time": time.time()
        }
        
        # 성능 모니터링 시작
        self.start_performance_monitoring()
        
    async def handle_client(self, websocket):
        """클라이언트 연결 처리"""
        client_id = f"client_{len(self.clients) + 1}"
        self.clients.add(websocket)
        
        # 성능 통계 업데이트
        self.performance_stats["active_connections"] += 1
        
        print(f"[INFO] 클라이언트 연결됨. 현재 연결 수: {self.performance_stats['active_connections']}")
        
        # 클라이언트별 초기화
        self.hand_detection_timers[client_id] = {"start_time": None, "detected": False}
        self.hand_movement_trackers[client_id] = {"positions": [], "record_started": False}
        
        try:
            async for message in websocket:
                try:
                    data = json.loads(message)
                    await self.process_message(websocket, data, client_id)
                except json.JSONDecodeError:
                    pass
                except Exception as e:
                    pass
                    
        except websockets.exceptions.ConnectionClosed:
            pass
        except Exception as e:
            pass
        finally:
            # 클라이언트 연결 해제 시 정리
            if client_id in self.hand_detection_timers:
                del self.hand_detection_timers[client_id]
            if client_id in self.hand_movement_trackers:
                del self.hand_movement_trackers[client_id]
            self.clients.remove(websocket)
            
            # 성능 통계 업데이트
            self.performance_stats["active_connections"] -= 1
            print(f"[INFO] 클라이언트 연결 해제. 현재 연결 수: {self.performance_stats['active_connections']}")
    
    async def process_message(self, websocket, data, client_id):
        """메시지 처리"""
        message_type = data.get("type")
        
        if message_type == "video_frame":
            await self.process_video_frame(websocket, data, client_id)
        elif message_type == "ping":
            await self.send_pong(websocket)
    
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
                    "type": "hand_detection_result",
                    "timestamp": datetime.now().isoformat(),
                    "detections": [],
                    "total_detections": 0,
                    "frame_count": self.total_frames
                }
                await websocket.send(json.dumps(response))
                return
            
            # Base64 디코딩
            image_data = data.get("image")
            if not image_data:
                return
            
            image_bytes = base64.b64decode(image_data.split(',')[1] if ',' in image_data else image_data)
            nparr = np.frombuffer(image_bytes, np.uint8)
            frame = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
            
            if frame is None:
                return
            
            self.total_frames += 1
            
            # YOLO 손 감지
            results = self.model(frame, verbose=False)
            result = results[0]
            hand_boxes = result.boxes
            
            # 손 감지 결과 처리
            detections = []
            hand_detected = False
            
            if len(hand_boxes) > 0:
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
            
            # 손 탐지 지속 시간 확인
            current_time = datetime.now()
            room_name = data.get("room", "Unknown")
            client_name = data.get("name", "Unknown")
            
            if hand_detected:
                # 손이 감지된 경우
                if self.hand_detection_timers[client_id]["start_time"] is None:
                    self.hand_detection_timers[client_id]["start_time"] = current_time
                    self.hand_detection_timers[client_id]["detected"] = False
                else:
                    elapsed_time = (current_time - self.hand_detection_timers[client_id]["start_time"]).total_seconds()
                    
                    if elapsed_time >= self.detection_threshold and not self.hand_detection_timers[client_id]["detected"]:
                        self.hand_detection_timers[client_id]["detected"] = True
                        formatted_time = current_time.strftime("%Y-%m-%d %H:%M:%S")
                        print(f"[Hand detected] room: {room_name}, name: {client_name}, time: {formatted_time}")
                        
                        # 회의 퇴장 명령 전송
                        leave_command = {
                            "type": "leave_meeting",
                            "event": "continuous_detection",
                            "message": "손을 2초간 들고 있어서 회의에서 퇴장됩니다",
                            "room": room_name,
                            "name": client_name,
                            "timestamp": formatted_time
                        }
                        await websocket.send(json.dumps(leave_command))
                
                # 손 이동 추적
                if len(detections) > 0:
                    bbox = detections[0]["bbox"]
                    center_x = (bbox["x1"] + bbox["x2"]) // 2
                    center_y = (bbox["y1"] + bbox["y2"]) // 2
                    
                    self.hand_movement_trackers[client_id]["positions"].append({
                        "x": center_x,
                        "y": center_y,
                        "timestamp": current_time
                    })
                    
                    # 최근 10개 위치만 유지
                    if len(self.hand_movement_trackers[client_id]["positions"]) > 10:
                        self.hand_movement_trackers[client_id]["positions"].pop(0)
                    
                    # 왼쪽에서 오른쪽으로의 이동 확인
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
            else:
                # 손이 감지되지 않은 경우 타이머 리셋
                self.hand_detection_timers[client_id]["start_time"] = None
                self.hand_detection_timers[client_id]["detected"] = False
                self.hand_movement_trackers[client_id]["positions"] = []
                self.hand_movement_trackers[client_id]["record_started"] = False
            
            # 성능 통계 업데이트
            self.performance_stats["total_frames_processed"] += 1
            
            # 결과 전송
            response = {
                "type": "hand_detection_result",
                "timestamp": datetime.now().isoformat(),
                "detections": detections,
                "total_detections": len(detections),
                "frame_count": self.total_frames
            }
            
            await websocket.send(json.dumps(response))
                
        except Exception as e:
            print(f"[ERROR] 프레임 처리 오류: {e}")
    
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
                    if self.performance_stats["total_frames_processed"] % 100 == 0:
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
        await websocket.send(json.dumps(response))
    
    async def start_server(self):
        """서버 시작"""
        print(f"[START] 간소화된 손 인식 서버를 시작합니다... (포트: {self.port})")
        
        server = await websockets.serve(
            self.handle_client,
            self.host,
            self.port
        )
        
        print(f"[SUCCESS] 서버가 시작되었습니다. ws://{self.host}:{self.port}")
        print(f"[INFO] 지원 기능:")
        print(f"  - WebSocket: Base64 인코딩된 이미지 처리")
        print(f"  - 손 감지: 2초 지속 감지")
        print(f"  - 이동 감지: 왼쪽→오른쪽 이동 감지")
        print(f"  - 성능 모니터링: CPU, 메모리, 처리 프레임 수")
        
        await server.wait_closed()

async def main():
    """메인 함수"""
    print("=" * 60)
    print("간소화된 손 인식 서버")
    print("=" * 60)
    
    # 서버 설정
    host = "localhost"
    port = 8080
    
    # 서버 생성 및 시작
    server = SimpleHandDetectionServer(host, port)
    await server.start_server()

if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        print("\n[STOP] 서버를 종료합니다...")
    except Exception as e:
        print(f"[ERROR] 서버 오류: {e}")
