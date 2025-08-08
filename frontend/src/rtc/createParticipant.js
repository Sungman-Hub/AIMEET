import * as kurentoUtils from "@/lib/kurento-utils/lib/WebRtcPeer.esm.js";

/**
 * 참가자 하나에 대한 WebRTC 연결 및 UI 동작 관리 팩토리 함수
 *
 * @param {string} name        참가자 이름
 * @param {function} sendMessage  signaling 서버로 메시지를 보내는 함수
 */
export default function createParticipant(name, sendMessage) {
    let videoElement = null;
    let containerElement = null;
    let rtcPeer = null;
    let currentSource = "webcam";
    let screenTracks = [];

    /* ───────── util ───────── */
    const stopScreenTracks = () => {
        screenTracks.forEach((t) => t.stop());
        screenTracks = [];
        if (rtcPeer?.getLocalStream) {
            rtcPeer.getLocalStream()?.getVideoTracks().forEach((t) => t.stop());
        }
    };

    /* ───────── 카메라 토글 ───────── */
    const toggleCamera = (enabled) => {
        const sender = rtcPeer
            ?.peerConnection
            ?.getSenders()
            .find((s) => s.track && s.track.kind === "video");
        if (sender?.track) sender.track.enabled = enabled;
    };

    /* ───────── 소스 전환 ───────── */
    const switchSource = (source) => {
        if (source === currentSource) return;
        stopScreenTracks();
        rtcPeer?.dispose();
        rtcPeer = null;
        createSendPeer(source);
    };

    /* ───────── OFFER / ICE ───────── */
    const offerToReceiveVideo = (error, offerSdp) => {
        if (error) return console.error(`[${name}] SDP offer error`, error);
        sendMessage({ id: "receiveVideoFrom", sender: name, sdpOffer: offerSdp });
    };

    const onIceCandidate = (candidate) =>
        sendMessage({ id: "onIceCandidate", candidate, name });

    /* ───────── Peer 생성 (Send / Recv) ───────── */
    const createSendPeer = (source = "webcam") => {
        currentSource = source;
        if (!videoElement) return console.warn(`[${name}] videoElement가 없음`);

        const options = {
            localVideo: videoElement,
            sendSource: source,
            mediaConstraints: {
                audio: true,
                video: {
                    mandatory: { maxWidth: 640, maxFrameRate: 30, minFrameRate: 15 },
                },
            },
            onicecandidate: onIceCandidate,
        };

        rtcPeer = new kurentoUtils.WebRtcPeerSendonly(options, function (err) {
            if (err) return console.error(`[${name}] Sendonly 생성 실패`, err);

            /* 화면공유 트랙 관리 */
            const outTracks = this.peerConnection
                .getSenders()
                .map((s) => s.track)
                .filter(Boolean);
            const ms = new MediaStream(outTracks);
            videoElement.srcObject = ms;

            if (source === "screen") {
                stopScreenTracks();
                screenTracks = ms.getVideoTracks();
                screenTracks.forEach((track) =>
                    track.addEventListener("ended", () => {
                        sendMessage({ id: "switchSource", name, source: "webcam" });
                        switchSource("webcam");
                    })
                );
            }

            this.generateOffer(offerToReceiveVideo);
        });
    };

    const createRecvPeer = () => {
        if (!videoElement) return console.warn(`[${name}] videoElement가 없음`);
        const options = { remoteVideo: videoElement, onicecandidate: onIceCandidate };
        rtcPeer = new kurentoUtils.WebRtcPeerRecvonly(options, function (err) {
            if (err) return console.error(`[${name}] Recvonly 생성 실패`, err);
            this.generateOffer(offerToReceiveVideo);
        });
    };

    /* ───────── dispose ───────── */
    const dispose = () => {
        stopScreenTracks();
        rtcPeer?.dispose();
        rtcPeer = null;
        videoElement = null;
        containerElement = null;
    };

    /* ───────── public API ───────── */
    return {
        name,
        /* ▷ video 엘리먼트가 교체될 때 스트림 재-바인딩 */
        videoRef: (el) => {
            videoElement = el;          // el === null 이면 포인터 비움

            /* 새 video로 교체된 경우 */
            if (el && rtcPeer?.peerConnection) {
                /* Sendonly(내 화면) → getSenders / Recvonly(상대 화면) → getReceivers */
                const tracks =
                    rtcPeer.peerConnection.getSenders?.().map((s) => s.track) ??
                    rtcPeer.peerConnection.getReceivers?.().map((r) => r.track) ??
                    [];
                const valid = tracks.filter(Boolean);
                if (valid.length) {
                    el.srcObject = new MediaStream(valid);
                }
            }
        },
        containerRef: (el) => { if (el) containerElement = el; },
        get rtcPeer() { return rtcPeer; },
        createSendPeer,
        createRecvPeer,
        switchSource,
        toggleCamera,
        dispose,
    };
}
