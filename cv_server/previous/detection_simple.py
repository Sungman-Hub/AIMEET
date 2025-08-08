# hand_detection_server_v2.py
import asyncio, json, time, logging, ssl
from datetime import datetime
from typing import Dict, Tuple

import cv2
import numpy as np
import psutil
import websockets
import torch
from ultralytics import YOLO

# websockets 버전 호환성을 위한 타입 힌트
try:
    from websockets.legacy.server import WebSocketServerProtocol
except ImportError:
    from websockets import WebSocketServerProtocol

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
    handlers=[logging.FileHandler("hand_detection_v2.log", "a", "utf-8")]
)
log = logging.getLogger(__name__)

JPEG_MIME_PREFIX = b"\xff\xd8"  # 간단한 서명 검증용(JPEG SOI)

class HandDetectionServer:
    def __init__(self, host="0.0.0.0", port=8080, queue_size=32, workers=1):
        self.host, self.port = host, port

        # ─── YOLO 모델 ────────────────────────────────
        cuda_ok = torch.cuda.is_available()
        try:
            self.model = YOLO("model/best.pt")
            if cuda_ok:
                self.model = self.model.cuda().half()
            log.info("YOLO loaded (%s)", "GPU-FP16" if cuda_ok else "CPU")
        except Exception:
            log.exception("모델 로드 실패")
            raise

        # ─── 전역 상태 ────────────────────────────────
        self.clients: Dict[str, WebSocketServerProtocol] = {}
        self.frame_q: asyncio.Queue[Tuple[str, bytes]] = asyncio.Queue(maxsize=queue_size)
        self.workers = workers

        # 간단한 통계
        self.total_frames = 0
        self.start_ts = time.time()

    # ── WebSocket 핸들러 ──────────────────────────────
    async def handle_client(self, ws: WebSocketServerProtocol):
        client_id = f"c{len(self.clients)+1}"
        self.clients[client_id] = ws
        log.info("▲ %s connected (%d alive)", client_id, len(self.clients))

        try:
            # ① 첫 메시지는 JSON 메타(예: room, jwt)
            hello = await ws.recv()
            meta = json.loads(hello)
            log.debug("%s hello %s", client_id, meta)

            # ② 이후부터는 바이너리 JPEG 프레임
            async for msg in ws:
                if isinstance(msg, bytes):
                    # 매우 간단한 JPEG 서명 체크 (Optional)
                    if not msg.startswith(JPEG_MIME_PREFIX):
                        continue
                    try:
                        self.frame_q.put_nowait((client_id, msg))
                    except asyncio.QueueFull:
                        # 오래된 프레임은 drop – back-pressure
                        pass
                elif isinstance(msg, str):
                    # ping/pong 등
                    if msg == "ping":
                        await ws.send("pong")
        except websockets.exceptions.ConnectionClosed:
            pass
        finally:
            self.clients.pop(client_id, None)
            log.info("▼ %s disconnected (%d alive)", client_id, len(self.clients))

    # ── GPU 워커 ──────────────────────────────────────
    async def worker_loop(self, idx: int):
        while True:
            client_id, jpeg_bytes = await self.frame_q.get()
            self.total_frames += 1

            # 디코드
            img = cv2.imdecode(np.frombuffer(jpeg_bytes, np.uint8), cv2.IMREAD_COLOR)
            if img is None:
                continue

            # 추론
            t0 = time.time()
            with torch.no_grad():
                res = self.model(img, verbose=False)[0]
            infer_ms = (time.time() - t0) * 1e3

            # 결과 → bbox 1개만 예시
            detections = []
            for conf, (x1,y1,x2,y2) in zip(res.boxes.conf.cpu(), res.boxes.xyxy.cpu()):
                if conf < 0.5:         # thresh
                    continue
                detections.append(
                    {"conf": float(conf), "bbox": [int(x1), int(y1), int(x2), int(y2)]}
                )

            # 클라이언트에게 피드백
            ws = self.clients.get(client_id)
            if ws and detections:
                payload = {
                    "type": "hand_detection",
                    "ts": datetime.utcnow().isoformat(),
                    "latency_ms": round(infer_ms,1),
                    "detections": detections
                }
                try:
                    await ws.send(json.dumps(payload))
                except Exception:
                    pass  # 연결 끊겼을 수 있음

    # ── 모니터 ────────────────────────────────────────
    async def stats_logger(self):
        while True:
            await asyncio.sleep(10)
            up = time.time() - self.start_ts
            log.info("STATS up %.0fs  fps %.1f  q %d/%d  cpu %.1f%% mem %.1f%%",
                     up,
                     self.total_frames / up if up else 0,
                     self.frame_q.qsize(), self.frame_q.maxsize,
                     psutil.cpu_percent(), psutil.virtual_memory().percent)

    # ── 서버 스타트업 ──────────────────────────────────
    async def start(self):
        # SSL 예시 (옵션)
        ssl_ctx = None  # or ssl.create_default_context(ssl.Purpose.CLIENT_AUTH)
        # websockets 압축 off → JPEG 이미 압축
        ws_srv = await websockets.serve(
            self.handle_client,
            self.host,
            self.port,
            compression=None,
            ssl=ssl_ctx,
            max_size=2**20  # 1 MiB/frame
        )
        log.info("★ WS server @ ws://%s:%d (workers=%d)", self.host, self.port, self.workers)

        # 워커 및 모니터 태스크
        tasks = [asyncio.create_task(self.worker_loop(i)) for i in range(self.workers)]
        tasks.append(asyncio.create_task(self.stats_logger()))

        await ws_srv.wait_closed()
        for t in tasks:
            t.cancel()

# ── entrypoint ───────────────────────────────────────
if __name__ == "__main__":
    try:
        asyncio.run(HandDetectionServer(port=8080, workers=2).start())
    except KeyboardInterrupt:
        log.info("Server stopped by user")
