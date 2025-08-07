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

  const offerToReceiveVideo = (error, offerSdp) => {
    if (error) {
      console.error(`[${name}] SDP offer error:`, error);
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

  const onIceCandidate = (candidate) => {
    console.log(`[${name}] ❄️ Local ICE candidate`, candidate);
    const msg = {
      id: "onIceCandidate",
      candidate,
      name,
    };
    sendMessage(msg);
  };

  const createSendPeer = () => {
    if (!videoElement) return;
    const options = {
      localVideo: videoElement,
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
      this.generateOffer(offerToReceiveVideo);
    });
  };

  const createRecvPeer = () => {
    if (!videoElement) return;
    const options = {
      remoteVideo: videoElement,
      onicecandidate: onIceCandidate,
    };

    rtcPeer = new kurentoUtils.WebRtcPeerRecvonly(options, function (error) {
      if (error) return console.error(`[${name}] Recvonly 생성 실패:`, error);
      this.generateOffer(offerToReceiveVideo);
    });
  };

  const toggleMain = () => {
    const existingMain = document.getElementsByClassName("participant main");
    Array.from(existingMain).forEach((el) => {
      el.className = "participant";
    });
    if (containerElement) {
      containerElement.className = "participant main";
    }
  };

  const dispose = () => {
    console.log(`[${name}] 🧹 Disposing participant`);
    rtcPeer?.dispose();
    rtcPeer = null;
  };

  return {
    name,
    videoRef: (el) => { videoElement = el; },
    containerRef: (el) => { containerElement = el; },
    get rtcPeer() { return rtcPeer; },
    createSendPeer,
    createRecvPeer,
    toggleMain,
    dispose,
  };
}
