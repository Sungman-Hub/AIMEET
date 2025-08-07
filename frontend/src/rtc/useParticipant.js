// src/hooks/useParticipant.js
import { useRef, useCallback } from "react";
import * as kurentoUtils from "@/lib/kurento-utils/lib/index.js";

/**
 * 참가자 하나에 대한 WebRTC 연결 및 UI 동작 관리 훅
 *
 * @param {string} name - 참가자 이름
 * @param {function} sendMessage - signaling 서버로 메시지를 보내는 함수
 * @returns {object} 참가자 관련 기능/참조
 */
export default function useParticipant(name, sendMessage) {
  const videoRef = useRef(null); // <video> 엘리먼트 참조
  const containerRef = useRef(null); // 전체 컨테이너 <div>
  const rtcPeerRef = useRef(null); // WebRtcPeer 객체

  /**
   * SDP Offer 생성 후 signaling 서버로 전송
   */
  const offerToReceiveVideo = useCallback((error, offerSdp) => {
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
  }, [name, sendMessage]);

  /**
   * ICE 후보 전송 처리
   */
  const onIceCandidate = useCallback((candidate) => {
    console.log(`[${name}] ❄️ Local ICE candidate`, candidate);
    const msg = {
      id: "onIceCandidate",
      candidate,
      name,
    };
    sendMessage(msg);
  }, [name, sendMessage]);

  /**
   * 본인의 영상 송신을 위한 WebRTC 연결 생성
   */
  const createSendPeer = useCallback(() => {
    if (!videoRef.current) return;
    const options = {
      localVideo: videoRef.current,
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

    rtcPeerRef.current = new kurentoUtils.WebRtcPeerSendonly(options, function (error) {
      if (error) return console.error(`[${name}] Sendonly 생성 실패:`, error);
      this.generateOffer(offerToReceiveVideo);
    });
  }, [name, onIceCandidate, offerToReceiveVideo]);

  /**
   * 타인의 영상을 수신하는 WebRTC 연결 생성
   */
  const createRecvPeer = useCallback(() => {
    if (!videoRef.current) return;
    const options = {
      remoteVideo: videoRef.current,
      onicecandidate: onIceCandidate,
    };

    rtcPeerRef.current = new kurentoUtils.WebRtcPeerRecvonly(options, function (error) {
      if (error) return console.error(`[${name}] Recvonly 생성 실패:`, error);
      this.generateOffer(offerToReceiveVideo);
    });
  }, [name, onIceCandidate, offerToReceiveVideo]);

  /**
   * 메인 참가자로 전환 (CSS class 토글)
   */
  const toggleMain = useCallback(() => {
    const existingMain = document.getElementsByClassName("participant main");
    Array.from(existingMain).forEach((el) => {
      el.className = "participant";
    });
    if (containerRef.current) {
      containerRef.current.className = "participant main";
    }
  }, []);

  /**
   * WebRTC 연결 해제 및 컨테이너 제거
   */
  const dispose = useCallback(() => {
    console.log(`[${name}] 🧹 Disposing participant`);
    rtcPeerRef.current?.dispose();
    rtcPeerRef.current = null;
  }, [name]);

  return {
    name,
    videoRef,
    containerRef,
    rtcPeerRef,
    createSendPeer,
    createRecvPeer,
    toggleMain,
    dispose,
  };
}
