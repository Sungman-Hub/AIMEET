import ssl
import logging
import cv2
import numpy as np
from av import VideoFrame
from aiohttp import web
import aiohttp_cors
from aiortc import (
    RTCPeerConnection,
    RTCSessionDescription,
    MediaStreamTrack,
)
from ultralytics import YOLO
logging.getLogger('ultralytics').setLevel(logging.ERROR)

class VideoFrameProcessor(MediaStreamTrack):
    kind = "video"

    def __init__(self, track, room, name):
        super().__init__()
        self.track = track
        self.room = room
        self.name = name

    async def recv(self) -> VideoFrame:
        latest_frame = None

        # 빠르게 프레임 큐 비우기 (마지막 프레임만 유지)
        for _ in range(5):  # 큐에 여러 프레임이 있을 수 있으므로 몇 개 더 시도
            try:
                latest_frame = await self.track.recv()
            except Exception as e:
                print(f"프레임 수신 실패: {e}")
                break

        if latest_frame is None:
            return await self.track.recv()

        # YOLO 추론
        img = latest_frame.to_ndarray(format="bgr24")
        results = model(img)
        result = results[0]
        hand_boxes = result.boxes
        hand_count = len(hand_boxes)

        if hand_count > 0:
            confs = hand_boxes.conf.cpu().numpy()
            high_conf_hands = [c for c in confs if c > 0.9]

            if len(high_conf_hands) > 0:
                print(f"{self.room} 방의 {self.name} (이)가 손 들었음! ({len(high_conf_hands)}개, 확률: {high_conf_hands})")

        return latest_frame  # 원본 프레임 그대로 반환

rooms = {}

async def cleanup(room, name):
    pc = rooms.get(room, {}).pop(name, None)
    if pc:
        await pc.close()
        print(f"{room} 방의 {name} PeerConnection 닫힘")
    
    if room in rooms and not rooms[room]:
        del rooms[room]
        print(f"{room} 방 삭제됨 (참가자 없음)")


async def offer(request):
    params = await request.json()
    room = params.get("room", "default")
    name = params.get("name", "default")
    if room not in rooms:
        rooms[room] = {}
    offer = RTCSessionDescription(sdp=params["sdp"], type=params["type"])

    pc = RTCPeerConnection()

    rooms[room][name] = pc

    @pc.on("track")
    def on_track(track):
        print("Track received:", track.kind)
        if track.kind == "video":
            processor = VideoFrameProcessor(track, room, name)
            pc.addTrack(processor)

    @pc.on("connectionstatechange")
    async def on_connectionstatechange():
        print(f"{room} 방의 {name} 연결 상태: {pc.connectionState}")
        if pc.connectionState in ["failed", "disconnected", "closed"]:
            print(f"{room} 방의 {name} 연결 종료됨. 정리 중...")
            await cleanup(room, name)

    await pc.setRemoteDescription(offer)
    answer = await pc.createAnswer()
    await pc.setLocalDescription(answer)

    return web.json_response({
        "sdp": pc.localDescription.sdp,
        "type": pc.localDescription.type
    })


# CUDA 사용 가능 여부 확인 후 모델 로드
try:
    model = YOLO("model/best.pt").cuda()
    print("GPU 모드로 실행됩니다.")
except:
    model = YOLO("model/best.pt")
    print("CPU 모드로 실행됩니다.")

app = web.Application()
app.router.add_post("/offer", offer)

ssl_context = ssl.create_default_context(ssl.Purpose.CLIENT_AUTH)
ssl_context.load_cert_chain('cert.pem', 'key.pem')

cors = aiohttp_cors.setup(app, defaults={
    "*": aiohttp_cors.ResourceOptions(
        allow_credentials=True,
        expose_headers="*",
        allow_headers="*"
    )
})

for route in list(app.router.routes()):
    cors.add(route)

web.run_app(app, port=443, ssl_context=ssl_context)