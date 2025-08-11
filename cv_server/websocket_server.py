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
        
        # 사용자 및 방 정보 관리를 위한 데이터 구조
        self.user_room_map = {}  # {client_id: {"user_id": user_id, "room_id": room_id}}
        self.room_users_map = {}  # {room_id: set(user_ids)}
        self.client_websocket_map = {}  # {client_id: websocket}
        
        # 손들기 추적을 위한 데이터 구조
        self.hand_raise_tracker = {}  # {client_id: {"start_time": timestamp, "duration": seconds}}
        
    def get_all_rooms_info(self):
        """모든 방 정보를 조회하는 메서드 (콘솔 명령어용)"""
        rooms_info = []
        
        # 디버깅 출력
        print(f"[DEBUG] room_users_map 내용: {self.room_users_map}")
        print(f"[DEBUG] user_room_map 내용: {self.user_room_map}")
        
        for room_id, users in self.room_users_map.items():
            # 사용자별 닉네임 정보 수집
            user_info_list = []
            for user_id in users:
                nickname = None
                # user_room_map에서 해당 사용자의 닉네임 찾기
                for client_info in self.user_room_map.values():
                    if client_info["user_id"] == user_id:
                        nickname = client_info.get("nickname", user_id)
                        break
                
                if nickname and nickname != user_id:
                    user_info_list.append(f"{user_id} ({nickname})")
                else:
                    user_info_list.append(str(user_id))
            
            rooms_info.append({
                "room_id": room_id,
                "user_count": len(users),
                "users": list(users),
                "user_info_list": user_info_list
            })
        
        return rooms_info
    
    def get_room_info(self, room_id):
        """특정 방 정보를 조회하는 메서드 (콘솔 명령어용)"""
        # 문자열로 변환하여 비교 (숫자형 ID도 처리)
        room_id_str = str(room_id)
        
        # 방 목록 출력 (디버깅용)
        print(f"[DEBUG] 현재 방 목록 키: {list(self.room_users_map.keys())}")
        
        # 문자열 키로 비교
        for key in self.room_users_map.keys():
            if str(key) == room_id_str:
                users = self.room_users_map[key]
                
                # 사용자별 닉네임 정보 수집
                user_info_list = []
                for user_id in users:
                    nickname = None
                    # user_room_map에서 해당 사용자의 닉네임 찾기
                    for client_info in self.user_room_map.values():
                        if client_info["user_id"] == user_id:
                            nickname = client_info.get("nickname", user_id)
                            break
                    
                    if nickname and nickname != user_id:
                        user_info_list.append(f"{user_id} ({nickname})")
                    else:
                        user_info_list.append(str(user_id))
                
                return {
                    "room_id": key,
                    "user_count": len(users),
                    "users": list(users),
                    "user_info_list": user_info_list
                }
        
        return None

    async def handle_client(self, websocket):
        """클라이언트 연결 처리"""
        client_id = f"client_{len(self.clients) + 1}"
        self.clients.add(websocket)
        self.client_websocket_map[client_id] = websocket
        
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
            
            # 손들기 추적 정보 삭제
            if client_id in self.hand_raise_tracker:
                del self.hand_raise_tracker[client_id]
            
            # 클라이언트-웹소켓 매핑 삭제
            if client_id in self.client_websocket_map:
                del self.client_websocket_map[client_id]
            
            # 사용자 퇴장 처리
            if client_id in self.user_room_map:
                user_info = self.user_room_map[client_id]
                user_id = user_info["user_id"]
                room_id = user_info["room_id"]
                
                # 같은 사용자가 다른 클라이언트로 접속 중인지 확인
                same_user_other_client = False
                for other_client_id, info in self.user_room_map.items():
                    if (other_client_id != client_id and 
                        info["user_id"] == user_id and 
                        info["room_id"] == room_id):
                        same_user_other_client = True
                        print(f"[INFO] 사용자 '{user_id}'는 다른 클라이언트({other_client_id})로 방 '{room_id}'에 접속 중입니다.")
                        break
                
                # 다른 클라이언트로 접속 중이 아닌 경우에만 방에서 제거
                if not same_user_other_client:
                    if room_id in self.room_users_map and user_id in self.room_users_map[room_id]:
                        self.room_users_map[room_id].remove(user_id)
                        print(f"[INFO] 사용자 '{user_id}'가 방 '{room_id}'에서 퇴장했습니다.")
                        
                        # 방이 비었으면 방 정보 삭제
                        if not self.room_users_map[room_id]:
                            del self.room_users_map[room_id]
                            print(f"[INFO] 방 '{room_id}'이(가) 비어 있어 삭제되었습니다.")
                
                # 사용자 매핑 정보 삭제
                del self.user_room_map[client_id]
            
            print(f"[INFO] 클라이언트 연결 해제: {client_id}. 현재 연결 수: {len(self.clients)}")
            print(f"[INFO] 현재 활성 방 목록: {list(self.room_users_map.keys())}")

    async def process_message(self, websocket, data, client_id):
        """메시지 타입에 따른 처리"""
        message_type = data.get("type")
        
        if message_type == "video_frame":
            await self.process_video_frame(websocket, data, client_id)
        elif message_type == "ping":
            await self.send_pong(websocket)
        elif message_type == "join":
            await self.handle_join(websocket, data, client_id)
        elif message_type == "get_room_status":
            await self.handle_get_room_status(websocket, data, client_id)
        elif message_type == "get_all_rooms":
            await self.handle_get_all_rooms(websocket)
        elif message_type == "manual_request_speak":
            # 수동으로 발언권 요청 처리
            await self.handle_manual_request_speak(websocket, data, client_id)
        else:
            print(f"[WARNING] 알 수 없는 메시지 타입: {message_type}")
            
    async def handle_manual_request_speak(self, websocket, data, client_id):
        """수동 발언권 요청 처리"""
        try:
            if client_id in self.user_room_map:
                user_id = self.user_room_map[client_id]["user_id"]
                room_id = self.user_room_map[client_id]["room_id"]
                
                # 발언권 요청 메시지 생성 (닉네임 정보 포함)
                nickname = self.user_room_map[client_id].get("nickname", user_id)
                print(f"[DEBUG] 수동 발언권 요청 시 사용자 정보: user_id={user_id}, nickname={nickname}")
                request_message = {
                    "type": "request_speak",
                    "user_id": user_id,
                    "name": nickname,
                    "room": room_id,
                    "room_id": room_id,
                    "message": data.get("message") or "발언권을 요청합니다",
                    "timestamp": datetime.now().isoformat(),
                    "event": "manual_request"
                }
                
                # 같은 방의 모든 사용자에게 메시지 전송
                await self.broadcast_to_room(room_id, request_message)
                print(f"[INFO] 사용자 '{user_id}'의 수동 발언권 요청이 방 '{room_id}'에 전송되었습니다.")
                
                # 요청자에게 확인 메시지 전송
                confirm_message = {
                    "type": "request_speak_confirm",
                    "message": "발언권 요청이 전송되었습니다.",
                    "timestamp": datetime.now().isoformat()
                }
                await websocket.send(json.dumps(confirm_message))
                
        except Exception as e:
            print(f"[ERROR] 수동 발언권 요청 처리 오류: {e}")
            await self.send_error_message(websocket, "발언권 요청 처리 중 오류가 발생했습니다.")
            
    async def handle_get_room_status(self, websocket, data, client_id):
        """특정 방의 상태 정보 요청 처리"""
        room_id = data.get("room")
        
        if not room_id:
            # client_id에 해당하는 방 정보 조회
            if client_id in self.user_room_map:
                room_id = self.user_room_map[client_id]["room_id"]
            else:
                await self.send_error_message(websocket, "방 정보를 찾을 수 없습니다.")
                return
        
        users = list(self.room_users_map.get(room_id, []))
        
        response = {
            "type": "room_status",
            "room_id": room_id,
            "user_count": len(users),
            "users": users,
            "timestamp": datetime.now().isoformat()
        }
        
        await websocket.send(json.dumps(response))
        print(f"[INFO] 방 '{room_id}' 상태 정보 요청 처리 완료")
        
    async def handle_get_all_rooms(self, websocket):
        """모든 방 목록 요청 처리"""
        rooms_info = []
        
        for room_id, users in self.room_users_map.items():
            rooms_info.append({
                "room_id": room_id,
                "user_count": len(users),
                "users": list(users)
            })
        
        response = {
            "type": "all_rooms",
            "rooms_count": len(rooms_info),
            "rooms": rooms_info,
            "timestamp": datetime.now().isoformat()
        }
        
        await websocket.send(json.dumps(response))
        print(f"[INFO] 전체 방 목록 요청 처리 완료 (총 {len(rooms_info)}개 방)")

    async def process_video_frame(self, websocket, data, client_id):
        """비디오 프레임 처리"""
        try:
            # 사용자 및 방 정보 로깅 (주기적으로)
            if client_id in self.user_room_map:
                user_id = self.user_room_map[client_id]["user_id"]
                room_id = self.user_room_map[client_id]["room_id"]
                
                # 1분에 한 번 정도 로깅 (client_id의 해시값을 이용해 분산)
                if hash(client_id + str(datetime.now().minute)) % 60 == 0:
                    print(f"[MONITOR] 사용자 '{user_id}'가 방 '{room_id}'에서 활동 중")
            
            # 프레임 처리 및 모션 감지
            detection_result = await self.motion_detector.process_frame(data, client_id)
            
            if detection_result:
                # 모션 감지 시 사용자 및 방 정보 추가
                if client_id in self.user_room_map:
                    user_id = self.user_room_map[client_id]["user_id"]
                    room_id = self.user_room_map[client_id]["room_id"]
                    detection_result["user_id"] = user_id
                    detection_result["room_id"] = room_id
                    
                    # 손 감지 처리
                    if detection_result.get("total_detections", 0) > 0:
                        print(f"[INFO] 총 {detection_result['total_detections']}개의 손 감지됨 (사용자: {user_id}, 방: {room_id})")
                        
                        # 손들기 시작 시간 기록
                        current_time = datetime.now().timestamp()
                        
                        if client_id not in self.hand_raise_tracker:
                            # 처음 손 감지
                            self.hand_raise_tracker[client_id] = {
                                "start_time": current_time,
                                "duration": 0,
                                "notified": False
                            }
                        else:
                            # 손들기 지속 시간 계산
                            start_time = self.hand_raise_tracker[client_id]["start_time"]
                            duration = current_time - start_time
                            self.hand_raise_tracker[client_id]["duration"] = duration
                            
                            # 2초 이상 손들기 유지 시 발언권 요청 처리
                            if duration >= 2.0 and not self.hand_raise_tracker[client_id]["notified"]:
                                self.hand_raise_tracker[client_id]["notified"] = True
                                
                                # 발언권 요청 메시지 생성 (닉네임 정보 포함)
                                nickname = self.user_room_map[client_id].get("nickname", user_id)
                                print(f"[DEBUG] 발언권 요청 시 사용자 정보: user_id={user_id}, nickname={nickname}")
                                
                                # 발언권 요청 토스트 메시지 생성
                                toast_message = {
                                    "type": "hand_raise_toast",
                                    "user_id": user_id,
                                    "nickname": nickname,
                                    "room": room_id,
                                    "message": f"{nickname}님이 발언권을 요청합니다.",
                                    "timestamp": datetime.now().isoformat(),
                                    "event": "hand_raised"
                                }
                                
                                # 같은 방의 모든 사용자에게 토스트 메시지 전송
                                await self.broadcast_to_room(room_id, toast_message)
                                print(f"[INFO] 사용자 '{user_id}'의 발언권 요청 토스트가 방 '{room_id}'의 모든 사용자에게 전송되었습니다.")
                                
                                # 기존 발언권 요청 메시지도 전송 (기존 기능 유지)
                                request_message = {
                                    "type": "request_speak",
                                    "user_id": user_id,
                                    "name": nickname,
                                    "room": room_id,
                                    "room_id": room_id,
                                    "message": "손을 2초간 들어서 발언권을 요청합니다",
                                    "timestamp": datetime.now().isoformat(),
                                    "event": "hand_raised"
                                }
                                
                                # 같은 방의 모든 사용자에게 메시지 전송
                                await self.broadcast_to_room(room_id, request_message)
                                print(f"[INFO] 사용자 '{user_id}'의 발언권 요청이 방 '{room_id}'에 전송되었습니다.")
                    else:
                        # 손이 감지되지 않으면 추적 정보 초기화
                        if client_id in self.hand_raise_tracker:
                            del self.hand_raise_tracker[client_id]
                
                # 감지된 모션에 따른 명령 전송
                await self.send_motion_command(websocket, detection_result)
                
                # 두 손 감지 시 토스트 메시지 전송
                if detection_result.get("type") == "hand_raise_toast":
                    nickname = detection_result.get("nickname", detection_result.get("name", "Unknown"))
                    room_id = detection_result.get("room", room_id)
                    
                    # 토스트 메시지 생성
                    toast_message = {
                        "type": "hand_raise_toast",
                        "user_id": detection_result.get("user_id", user_id),
                        "nickname": nickname,
                        "room": room_id,
                        "message": f"{nickname}님이 발언권을 요청합니다.",
                        "timestamp": detection_result.get("timestamp", datetime.now().isoformat()),
                        "event": detection_result.get("event", "hand_raised")
                    }
                    
                    # 같은 방의 모든 사용자에게 토스트 메시지 전송
                    await self.broadcast_to_room(room_id, toast_message)
                    print(f"[INFO] 두 손 감지 발언권 요청 토스트가 방 '{room_id}'의 모든 사용자에게 전송되었습니다.")
                
        except Exception as e:
            print(f"[ERROR] 프레임 처리 오류: {e}")
            await self.send_error_message(websocket, "프레임 처리 오류")

    async def handle_join(self, websocket, data, client_id):
        """클라이언트 입장 처리"""
        room_name = data.get("room", "Unknown")
        user_name = data.get("name", "Unknown")
        # 닉네임 정보 추출 (없으면 user_name 사용)
        nickname = data.get("nickname", user_name)
        
        # 디버깅: 데이터 타입 확인
        print(f"[DEBUG] 입장 처리 - room_name 타입: {type(room_name)}, 값: {room_name}")
        print(f"[DEBUG] 입장 처리 - user_name 타입: {type(user_name)}, 값: {user_name}")
        print(f"[DEBUG] 입장 처리 - nickname 타입: {type(nickname)}, 값: {nickname}")
        print(f"[DEBUG] 전체 입장 데이터: {data}")
        
        # 같은 방에 이미 같은 사용자가 있는지 확인 (WebRTC와 CV 서버 연결이 별도로 이루어질 수 있음)
        already_in_room = False
        for existing_client_id, info in self.user_room_map.items():
            if info["user_id"] == user_name and info["room_id"] == room_name and existing_client_id != client_id:
                print(f"[INFO] 사용자 '{user_name}'는 이미 방 '{room_name}'에 접속 중입니다 (클라이언트 ID: {existing_client_id})")
                already_in_room = True
                break
        
        # 사용자-방 매핑 정보 저장
        self.user_room_map[client_id] = {
            "user_id": user_name,
            "room_id": room_name,
            "nickname": nickname
        }
        
        # 방-사용자 매핑 정보 업데이트 (이미 있는 경우 중복 추가 방지)
        if room_name not in self.room_users_map:
            self.room_users_map[room_name] = set()
        
        # 이미 방에 있는 사용자가 아닌 경우에만 추가
        if not already_in_room:
            self.room_users_map[room_name].add(user_name)
        
        # 현재 방 상태 로깅
        users_in_room = self.room_users_map.get(room_name, set())
        print(f"[INFO] 방 '{room_name}'의 현재 사용자: {', '.join(str(u) for u in users_in_room)}")
        print(f"[DEBUG] 방 목록 업데이트 후: {list(self.room_users_map.keys())}")
        print(f"[DEBUG] 방 '{room_name}'의 사용자 수: {len(users_in_room)}명")
        
        response = {
            "type": "join_ack",
            "client_id": client_id,
            "room": room_name,
            "name": user_name,
            "users_in_room": list(users_in_room),  # 현재 방에 있는 사용자 목록 전송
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
            
    async def broadcast_to_room(self, room_id, message):
        """특정 방의 모든 사용자에게 메시지 전송"""
        try:
            # 방에 속한 모든 사용자 찾기
            if room_id not in self.room_users_map:
                return
                
            users_in_room = self.room_users_map[room_id]
            
            # 각 사용자에게 메시지 전송
            for client_id, info in self.user_room_map.items():
                if info["user_id"] in users_in_room and info["room_id"] == room_id:
                    if client_id in self.client_websocket_map:
                        websocket = self.client_websocket_map[client_id]
                        try:
                            await websocket.send(json.dumps(message))
                        except Exception as e:
                            print(f"[ERROR] 사용자 '{info['user_id']}'에게 메시지 전송 실패: {e}")
            
            print(f"[INFO] 메시지가 방 '{room_id}'의 {len(users_in_room)}명에게 전송되었습니다.")
        except Exception as e:
            print(f"[ERROR] 방 전체 메시지 전송 실패: {e}")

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

