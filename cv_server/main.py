import asyncio
import threading
import sys
import os
import torch
from websocket_server import WebSocketServer

# GPU 설정 - 8번 디바이스 사용
os.environ["CUDA_VISIBLE_DEVICES"] = "8"

# Ultralytics 설정 디렉토리 지정 (권한 문제 해결)
os.environ["YOLO_CONFIG_DIR"] = os.path.join(os.path.dirname(os.path.abspath(__file__)), "ultralytics_config")
# 설정 디렉토리가 없으면 생성
if not os.path.exists(os.environ["YOLO_CONFIG_DIR"]):
    try:
        os.makedirs(os.environ["YOLO_CONFIG_DIR"])
        print(f"[INFO] Ultralytics 설정 디렉토리 생성: {os.environ['YOLO_CONFIG_DIR']}")
    except Exception as e:
        print(f"[WARNING] Ultralytics 설정 디렉토리 생성 실패: {e}")

# 전역 서버 인스턴스
server_instance = None

def console_input_handler():
    """콘솔 입력을 처리하는 스레드 함수"""
    global server_instance
    
    print("[INFO] 콘솔 명령어 인터페이스가 활성화되었습니다.")
    print("[INFO] 사용 가능한 명령어:")
    print("       1 - 활성화된 모든 방 목록 조회")
    print("       2 - 특정 방의 상세 정보 조회")
    print("       q - 서버 종료")
    
    while True:
        try:
            command = input("명령어 입력> ")
            
            if command.lower() == 'q':
                print("[INFO] 서버를 종료합니다...")
                sys.exit(0)
            
            elif command == '1':
                # 모든 방 목록 조회
                rooms = server_instance.get_all_rooms_info()
                if not rooms:
                    print("[INFO] 현재 활성화된 방이 없습니다.")
                else:
                    print(f"\n[INFO] 활성화된 방 목록 (총 {len(rooms)}개):")
                    for idx, room in enumerate(rooms, 1):
                        print(f"  {idx}. 방 ID: {room['room_id']} - 사용자 {room['user_count']}명")
                        if 'user_info_list' in room and room['user_info_list']:
                            print(f"     사용자: {', '.join(room['user_info_list'])}")
                    print()
            
            elif command == '2':
                # 특정 방 정보 조회
                room_id = input("조회할 방 ID 입력: ")
                print(f"[DEBUG] 입력된 room_id: '{room_id}', 타입: {type(room_id)}")
                room_info = server_instance.get_room_info(room_id)
                
                if room_info:
                    print(f"\n[INFO] 방 '{room_id}' 정보:")
                    print(f"  - 사용자 수: {room_info['user_count']}명")
                    if 'user_info_list' in room_info and room_info['user_info_list']:
                        print(f"  - 사용자 목록: {', '.join(room_info['user_info_list'])}")
                    else:
                        print(f"  - 사용자 목록: {', '.join(room_info['users'])}")
                    print()
                else:
                    print(f"[INFO] 방 '{room_id}'이(가) 존재하지 않습니다.\n")
            
            else:
                print("[INFO] 알 수 없는 명령어입니다. 사용 가능한 명령어: 1, 2, q\n")
                
        except Exception as e:
            print(f"[ERROR] 명령어 처리 중 오류 발생: {e}\n")

async def main():
    """메인 함수"""
    global server_instance
    
    print("=" * 60)
    print("CV 서버 - 영상 처리 및 모션 인식")
    print("=" * 60)
    
    # GPU 정보 출력
    if torch.cuda.is_available():
        print(f"[INFO] GPU 사용 가능: {torch.cuda.get_device_name(0)}")
        print(f"[INFO] 설정된 GPU 디바이스: 8번 (CUDA_VISIBLE_DEVICES={os.environ.get('CUDA_VISIBLE_DEVICES', '설정 안됨')})")
    else:
        print("[WARNING] GPU를 사용할 수 없습니다. CPU를 사용합니다.")
    
    # 서버 설정
    host = "0.0.0.0"  # 모든 IP에서 접근 가능
    port = 3000
    use_ssl = True
    
    print("[INFO] 사용자 및 방 관리 기능이 활성화되었습니다.")
    print("[INFO] 다음 명령어로 방 정보를 요청할 수 있습니다:")
    print("       - get_room_status: 특정 방의 상태 정보 요청")
    print("       - get_all_rooms: 모든 방 목록 요청")
    
    # 콘솔 입력 처리 스레드 시작
    console_thread = threading.Thread(target=console_input_handler, daemon=True)
    console_thread.start()
    
    # 서버 생성 및 시작
    server = WebSocketServer(host, port, use_ssl)
    server_instance = server  # 전역 변수에 서버 인스턴스 저장
    await server.start()

if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        print("\n[STOP] 서버를 종료합니다...")
    except SystemExit:
        print("\n[STOP] 서버를 종료합니다...")
    except Exception as e:
        print(f"[ERROR] 서버 오류: {e}")
