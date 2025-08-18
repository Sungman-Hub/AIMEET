import cv2
import numpy as np
import base64
from datetime import datetime
from dataclasses import dataclass, asdict
from typing import Dict, List, Optional
import os
import torch

@dataclass
class HandPosition:
    x: int
    y: int
    timestamp: datetime

@dataclass
class MotionState:
    # 손 탐지 지속 시간 추적
    start_time: Optional[datetime] = None
    detected: bool = False
    
    # 손 이동 추적
    positions: List[HandPosition] = None
    record_started: bool = False
    
    # 두 손 감지 추적
    consecutive_frames: int = 0
    
    def __post_init__(self):
        if self.positions is None:
            self.positions = []

class MotionDetector:
    def __init__(self):
        """모션 감지 초기화"""
        # YOLO 모델 로드
        try:
            self.model = self.load_model()
        except Exception as e:
            print(f"[ERROR] 모델 로드 실패: {e}")
            raise
        
        # 설정값
        self.detection_threshold = 2.0  # 2초
        self.wave_threshold = 3         # 손 흔들기 감지를 위한 프레임 수
        self.frame_skip = 1            # 프레임 스킵 수
        
        # 클라이언트 상태 관리
        self.client_states: Dict[str, MotionState] = {}
        self.frame_counters: Dict[str, int] = {}

    def load_model(self):
        """YOLO 모델 로드 - GPU 8번 디바이스 사용"""
        try:
            # GPU 디바이스 확인 (환경변수는 main.py에서 이미 설정됨)
            if torch.cuda.is_available():
                device = torch.device("cuda:0")
                print(f"[INFO] 사용 중인 디바이스: {device} (물리적 디바이스: GPU 8번)")
            else:
                device = torch.device("cpu")
                print(f"[INFO] 사용 중인 디바이스: {device}")
            
            from ultralytics import YOLO
            model = YOLO("model/best.pt")
            
            # 모델 정보 출력
            print(f"[SUCCESS] 모델 로드 완료")
            print(f"[INFO] 모델 타입: {type(model)}")
            
            return model
        except Exception as e:
            print(f"[ERROR] 모델 로드 실패: {e}")
            raise

    def initialize_client(self, client_id: str):
        """새 클라이언트 초기화"""
        self.client_states[client_id] = MotionState()
        self.frame_counters[client_id] = 0

    def cleanup_client(self, client_id: str):
        """클라이언트 정리"""
        if client_id in self.client_states:
            del self.client_states[client_id]
        if client_id in self.frame_counters:
            del self.frame_counters[client_id]

    async def process_frame(self, data, client_id: str):
        """프레임 처리 및 모션 감지"""
        #print(f"[DEBUG] 프레임 수신 (클라이언트: {client_id}), (프레임 카운터: {self.frame_counters[client_id]})") # 로그 제거
        
        # 프레임 스킵 처리
        self.frame_counters[client_id] += 1
        if self.frame_counters[client_id] % self.frame_skip != 0:
            return None # 스킵된 프레임은 응답 없음

        try:
            # 이미지 디코딩
            frame = self._decode_image(data.get("image"))
            if frame is None:
                return None

            # 모션 분석을 위해 사용자/방 정보 미리 추출
            room_name = data.get("room", "Unknown")
            client_name = data.get("name", "Unknown")

            # 손 감지
            detections = self._detect_hands(frame, client_name, room_name)
            
            # 모션 분석
            frame_width = frame.shape[1]
            return await self._analyze_motions(detections, data, client_id, client_name, room_name, frame_width)
            
        except Exception as e:
            print(f"[ERROR] 프레임 처리 오류: {e}")
            return None
    def _decode_image(self, image_data):
        """이미지 디코딩"""
        if not image_data:
            return None
            
        try:
            # Base64 데이터 처리
            if ',' in image_data:
                image_data = image_data.split(',')[1]
            
            image_bytes = base64.b64decode(image_data)
            nparr = np.frombuffer(image_bytes, np.uint8)
            frame = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
            
            return frame
        except Exception:
            return None

    def _detect_hands(self, frame, client_name, room_name):
        """손 감지"""
        try:
            # YOLO 모델로 손 감지 (GPU 8번 디바이스는 환경변수로 이미 설정됨)
            results = self.model(frame, verbose=False)
            
            detections = []
            for result in results:
                boxes = result.boxes
                for box in boxes:
                    if box.conf[0] > 0.9:
                        x1, y1, x2, y2 = map(int, box.xyxy[0])
                        confidence = float(box.conf[0])
                        detections.append({
                            "confidence": confidence,
                            "bbox": {"x1": x1, "y1": y1, "x2": x2, "y2": y2}
                        })
            
            if len(detections) > 0:
                print(f"[INFO] 총 {len(detections)}개의 손 감지됨 (사용자: {client_name}, 방: {room_name})")
                
            return detections
            
        except Exception as e:
            print(f"[ERROR] 손 감지 실패: {e}")
            return []

    def _process_detections(self, detections, frame_shape):
        """감지 결과 처리 - 더 이상 사용하지 않음"""
        return detections

    async def _analyze_motions(self, detections, data, client_id, client_name, room_name, frame_width):
        """모션 분석"""
        state = self.client_states[client_id]
        current_time = datetime.now()

        # 두 손 감지 처리
        if len(detections) >= 2:
            return self._handle_two_hands_motion(state, room_name, client_name)
        
        # 한 손 감지 처리
        elif len(detections) == 1:
            return await self._handle_single_hand_motion(
                detections[0], state, current_time, room_name, client_name, frame_width)
        
        # 손이 감지되지 않은 경우
        else:
            self._reset_state(state)
            return None

    def _handle_two_hands_motion(self, state, room_name, client_name):
        """두 손 모션 처리: 두 손을 2초간 유지 → 회의실 나가기"""
        current_time = datetime.now()
        
        # 두 손 감지 시작 시간 기록
        if state.start_time is None:
            state.start_time = current_time
            state.detected = False
            print(f"[INFO] 두 손 감지 시작... (사용자: {client_name}, 방: {room_name})")
            return None
        
        # 2초 경과 확인
        elapsed_time = (current_time - state.start_time).total_seconds()
        
        if elapsed_time >= self.detection_threshold and not state.detected:
            state.detected = True
            print(f"[ACTION] 두 손을 {self.detection_threshold}초간 유지 → 퇴장! (사용자: {client_name}, 방: {room_name})")
            
            return {
                "type": "leave_meeting",
                "event": "two_hands_detected",
                "message": f"두 손을 {self.detection_threshold}초간 유지하여 회의에서 퇴장합니다",
                "room": room_name,
                "name": client_name,
                "timestamp": datetime.now().isoformat()
            }
        
        return None

    async def _handle_single_hand_motion(self, detection, state, current_time, 
                                       room_name, client_name, frame_width):
        """한 손 모션 처리"""
        bbox = detection["bbox"]
        center_x = (bbox["x1"] + bbox["x2"]) // 2
        center_y = (bbox["y1"] + bbox["y2"]) // 2
        
        # 위치 기록
        state.positions.append(HandPosition(center_x, center_y, current_time))
        if len(state.positions) > 10:
            state.positions.pop(0)
            
        # 스와이프 동작 확인
        swipe_result = self._check_swipe_motion(state, frame_width, room_name, client_name)
        if swipe_result:
            return swipe_result
            
        # 손들기 동작 확인
        raise_result = self._check_raise_motion(state, current_time, room_name, client_name)
        if raise_result:
            return raise_result
            
        return None

    def _check_swipe_motion(self, state, frame_width, room_name, client_name):
        """중앙 세로선 '왼쪽→오른쪽' 교차 시에만 스와이프(녹음 시작) 감지"""
        if len(state.positions) >= 2 and not state.record_started:
            prev_x = state.positions[-2].x
            curr_x = state.positions[-1].x
            mid_x = frame_width // 2

            crossed_left_to_right = prev_x < mid_x <= curr_x

            if crossed_left_to_right:
                state.record_started = True
                print(f"[ACTION] 왼쪽→오른쪽 스와이프 동작 감지! (사용자: {client_name}, 방: {room_name})")
                # print(f"[INFO] 이동 거리...") # 로그 제거
                return {
                    "type": "record_start",
                    "event": "hand_swipe",
                    "message": "손을 왼쪽에서 오른쪽으로 움직여서 녹음을 시작합니다",
                    "room": room_name,
                    "name": client_name,
                    "timestamp": datetime.now().isoformat()
                }
        return None

    def _check_raise_motion(self, state, current_time, room_name, client_name):
        """손들기 동작 확인"""
        if state.start_time is None:
            state.start_time = current_time
            state.detected = False
            #print(f"[INFO] 손들기 시작 감지...", current_time, state.start_time) # 로그 제거
        else:
            elapsed_time = (current_time - state.start_time).total_seconds()
            
            if elapsed_time >= self.detection_threshold and not state.detected:
                state.detected = True
                print(f"[ACTION] {self.detection_threshold}초 이상 손들기 유지! (사용자: {client_name}, 방: {room_name})")
                # print(f"[INFO] 유지 시간...") # 로그 제거
                return {
                    "type": "request_speak",
                    "event": "hand_raised",
                    "message": "손을 2초간 들어서 발언권을 요청합니다",
                    "room": room_name,
                    "name": client_name,
                    "timestamp": datetime.now().isoformat()
                }
        return None

    def _reset_state(self, state):
        """상태 초기화"""
        state.start_time = None
        state.detected = False
        state.positions = []
        state.record_started = False
        state.consecutive_frames = 0
        # wave_detected는 더 이상 사용하지 않음

    def _create_skip_response(self):
        """스킵된 프레임 응답 생성"""
        return {
            "type": "detection_result",
            "timestamp": datetime.now().isoformat(),
            "detections": [],
            "total_detections": 0,
            "skipped": True
        }
