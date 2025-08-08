// src/lib/createParticipant.js
import * as kurentoUtils from "@/lib/kurento-utils/lib/WebRtcPeer.esm.js";

/**
 * 참가자 하나에 대한 WebRTC 연결 및 UI 동작 관리 팩토리 함수
 *
 * @param {string} name - 참가자 이름
 * @param {function} sendMessage - signaling 서버로 메시지를 보내는 함수
 * @returns {object} 참가자 관련 기능/참조
 */
export default function createParticipant(name, sendMessage) {
    let videoElement = null;
    let containerElement = null;
    let rtcPeer = null;
    let currentSource = "webcam";
    let screenTracks = [];                   // 🔗 현재 화면공유 트랙 저장

    /* ───────── 화면공유 트랙 정리 ───────── */
    const stopScreenTracks = () => {
        /* 1) 우리가 저장해 둔 트랙 */
        screenTracks.forEach((t) => t.stop());
        screenTracks = [];

        /* 2) 혹시 빠졌을 수도 있는 ‘원본’ 트랙 */
        if (rtcPeer?.getLocalStream) {
            const s = rtcPeer.getLocalStream();
            if (s) {
                s.getVideoTracks().forEach((t) => t.stop());
            }
        }
    };

    /** 화면공유 시작 */
    const startScreenShare = (callback) => {
        navigator.mediaDevices.getDisplayMedia({ video: true })
            .then((stream) => {
                const [videoTrack] = stream.getVideoTracks();
                console.log(`[${name}] 📺 화면공유 시작`, stream);
                if (stream.getVideoTracks().length === 0) {
                    console.error("❌ 비디오 트랙이 없습니다. 권한 거부 또는 브라우저 문제일 수 있습니다.");
                    return;
                }

                const pc = rtcPeer.peerConnection;
                const sender = pc.getSenders().find(s => s.track && s.track.kind === "video");

                if (sender) {
                    const oldTrack = sender.track; // 기존 트랙 저장
                    sender.replaceTrack(videoTrack)
                        .then(() => {
                            oldTrack.stop(); // 기존 트랙 정리
                            console.log("✅ replaceTrack 완료");

                            // Kurento 내부 스트림도 교체
                            const localStream = rtcPeer.getLocalStream();
                            if (localStream) {
                                localStream.removeTrack(localStream.getVideoTracks()[0]);
                                localStream.addTrack(videoTrack);
                                console.log("🔄 getLocalStream 갱신 완료");
                            }

                            // 로컬 미리보기
                            rtcPeer.localVideo.srcObject = stream;
                        })
                        .catch(err => {
                            console.error("❌ replaceTrack 실패:", err);
                        });
                    
                } else {
                    console.warn("⚠️ video sender를 찾지 못했습니다.");
                }
            })
            .catch((err) => {
                console.error("❌ 화면공유 실패:", err);
            });
    };

    /** 웹캠으로 복귀 */
    const stopScreenShare = () => {
        console.log(`navigator.mediaDevices.getUserMedia 호출`);
        navigator.mediaDevices.getUserMedia({ video: true, audio: true }).then((stream) => {
            const [videoTrack] = stream.getVideoTracks();
            console.log(`[${name}] 📺 화면공유 종료`, stream);
            if (stream.getVideoTracks().length === 0) {
                console.error("❌ 비디오 트랙이 없습니다. 권한 거부 또는 브라우저 문제일 수 있습니다.");
                return;
            }

            const pc = rtcPeer.peerConnection;
            const sender = pc.getSenders().find(s => s.track && s.track.kind === "video");

            if (sender) {

                const oldTrack = sender.track;
                sender.replaceTrack(videoTrack)
                    .then(() => {
                        oldTrack.stop(); // 기존 트랙 정리
                        console.log("✅ replaceTrack 완료");

                        // Kurento 내부 스트림도 교체
                        const localStream = rtcPeer.getLocalStream();
                        if (localStream) {
                            localStream.removeTrack(localStream.getVideoTracks()[0]);
                            localStream.addTrack(videoTrack);
                            console.log("🔄 getLocalStream 갱신 완료");
                        }
                        // 로컬 미리보기
                        rtcPeer.localVideo.srcObject = stream;
                    })
                    .catch(err => {
                        console.error("❌ replaceTrack 실패:", err);
                    });
            } else {
                console.warn("⚠️ video sender를 찾지 못했습니다.");
            }
        })

    };

    /** 소스 전환(webcam ↔ screen) */
    const switchSource = (source, callback) => {
        if (source === currentSource) return;
        if (source === "screen") {
            console.log(`[${name}] 🔄 화면공유 시작`);
            startScreenShare(callback);
        } else {
            console.log(`[${name}] 🔄 웹캠으로 복귀`);
            stopScreenShare();
        }
        currentSource = source;
        return currentSource;
    };

    /** SDP Offer 생성 후 signaling 서버로 전송 */
    const offerToReceiveVideo = (error, offerSdp) => {
        if (error) {
            console.error(`[${name}] ❌ SDP offer error:`, error);
            return;
        }

        const msg = {
            id: "receiveVideoFrom",
            sender: name,
            sdpOffer: offerSdp,
        };

        console.log(`[${name}] 📡 send SDP offer`);
        sendMessage(msg);
    };

    /** ICE 후보 처리 */
    const onIceCandidate = (candidate) => {
        console.log(`[${name}] ❄️ ICE candidate`, candidate);
        sendMessage({
            id: "onIceCandidate",
            candidate,
            name,
        });
    };

    /** ‘웹캠’ 또는 ‘화면공유’용 send-only Peer 생성 */
    const createSendPeer = (source = "webcam") => {
        currentSource = source;
        if (!videoElement) {
            console.warn(`[${name}] ⚠️ createSendPeer: videoElement is null`);
            return;
        }

        console.log(`[${name}] 🟢 createSendPeer 시작`);
        const options = {
            localVideo: videoElement,
            sendSource: source,
            mediaConstraints: {
                audio: true,
                video: {
                    mandatory: {
                        maxWidth: 640,
                        maxFrameRate: 30,
                        minFrameRate: 15,
                    },
                },
            },
            onicecandidate: onIceCandidate,
        };

        rtcPeer = new kurentoUtils.WebRtcPeerSendonly(options, function (error) {
            if (error) return console.error(`[${name}] Sendonly 생성 실패:`, error);

            const localStream = this.peerConnection.getSenders()
                .map(s => s.track)
                .filter(Boolean);

            if (localStream.length > 0 && videoElement) {
                const mediaStream = new MediaStream(localStream);
                videoElement.srcObject = mediaStream;
                console.log(`[${name}] ✅ 수동으로 local video.srcObject 설정 완료`, mediaStream);

                /* 화면공유 트랙 관리 & ‘브라우저 공유 중지’ 감지 */
                if (source === "screen") {
                    stopScreenTracks();            // 혹시 남아 있다면 먼저 정리
                    screenTracks = mediaStream.getVideoTracks();
                    screenTracks.forEach((track) => {
                        track.addEventListener("ended", () => {
                            console.log(`[${name}] 🛑 Screen share ended by browser UI`);
                            sendMessage({ id: "switchSource", name, source: "webcam" });
                            switchSource("webcam");  // 자동 복귀
                        });
                    });
                }
            } else {
                console.warn(`[${name}] ⚠️ 수동 연결 실패: 트랙 없음 또는 videoElement 없음`);
            }

            this.generateOffer(offerToReceiveVideo);
        });
    };

    /** 타인의 영상 수신용 peer 생성 */
    const createRecvPeer = () => {
        if (!videoElement) {
            console.warn(`[${name}] ⚠️ createRecvPeer: videoElement is null`);
            return;
        }

        const options = {
            remoteVideo: videoElement,
            onicecandidate: onIceCandidate,
        };

        rtcPeer = new kurentoUtils.WebRtcPeerRecvonly(options, function (error) {
            if (error) return console.error(`[${name}] Recvonly 생성 실패:`, error);
            this.generateOffer(offerToReceiveVideo); // ✅ 트랙 연결은 processAnswer 이후 자연스럽게
        });
    };




    /** 메인 화면 전환용 toggle */
    const toggleMain = () => {
        const existingMain = document.getElementsByClassName("participant main");
        Array.from(existingMain).forEach((el) => {
            el.className = "participant";
        });

        if (containerElement) {
            containerElement.className = "participant main";
        }
    };

    /** WebRTC 연결 해제 */
    const dispose = () => {
        console.log(`[${name}] 🧹 Disposing participant`);
        stopScreenTracks();
        rtcPeer?.dispose();
        rtcPeer = null;
        videoElement = null;
        containerElement = null;
    };

    return {
        name,
        videoRef: (el) => {
            videoElement = el;
            console.log(`[${name}] 🎥 videoRef 연결됨:`, el);
        },
        containerRef: (el) => {
            containerElement = el;
        },
        get rtcPeer() {
            return rtcPeer;
        },
        createSendPeer,
        createRecvPeer,
        switchSource,
        toggleMain,
        dispose,
    };
}
