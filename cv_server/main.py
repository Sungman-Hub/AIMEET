import asyncio
from websocket_server import WebSocketServer

async def main():
    """메인 함수"""
    print("=" * 60)
    print("CV 서버 - 영상 처리 및 모션 인식")
    print("=" * 60)
    
    # 서버 설정
    host = "0.0.0.0"  # 모든 IP에서 접근 가능
    port = 3000
    use_ssl = True   # SSL 사용 활성화
    
    # 서버 생성 및 시작
    server = WebSocketServer(host, port, use_ssl)
    await server.start()

if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        print("\n[STOP] 서버를 종료합니다...")
    except Exception as e:
        print(f"[ERROR] 서버 오류: {e}")
