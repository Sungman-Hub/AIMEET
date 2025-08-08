// src/components/MeetingRoom.jsx
import React, { useEffect, useRef, useState } from "react";
import useGroupCall from "./useGroupCall";
import ParticipantView from "./ParticipantView";

/**
 * 화상회의 방 전체 컴포넌트
 */
const MeetingRoom = ({ token, myName, roomName }) => {
  const {
    participants,
    micOn,
    joinRoom,
    leaveRoom,
    toggleMic,
  } = useGroupCall(token, myName, roomName);

  const cvWsRef = useRef(null);
  const [cvConnected, setCvConnected] = useState(false);
  const [handDetected, setHandDetected] = useState(false);
  const frameIntervalRef = useRef(null);

  // CV 서버 연결 함수
  const connectToCvServer = () => {
    console.log("[CV] CV 서버 연결 시도...");
    const serverIP = window.location.hostname;
    const wsUrl = `wss://${serverIP}:3000`;
    
    const ws = new WebSocket(wsUrl);
    cvWsRef.current = ws;

    ws.onopen = () => {
      console.log(`[CV] WebSocket 연결 성공: ${wsUrl}`);
      setCvConnected(true);
      ws.send(JSON.stringify({ type: 'join', name: myName, room: roomName }));
      // -- 타이밍 문제 해결을 위해 여기서 startSendingFrames() 호출 제거 --
    };

    ws.onclose = (event) => {
      console.warn(`[CV] WebSocket 연결 종료. 코드: ${event.code}`);
      setCvConnected(false);
      stopSendingFrames();
    };

    ws.onerror = (error) => {
      console.error("[CV] WebSocket 오류:", error);
      setCvConnected(false);
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'detection_result' && data.total_detections > 0) {
          console.log('[CV] 손 감지됨:', data);
          setHandDetected(true);
        } else {
          setHandDetected(false);
        }
        // 다른 모션 이벤트 처리
        if (data.type === 'leave_meeting' || data.type === 'record_start' || data.type === 'request_speak') {
          alert(`[${data.event}] ${data.message}`);
          if(data.type === 'leave_meeting') leaveRoom();
        }
      } catch (e) {
        // console.error('[CV] 메시지 처리 오류:', e);
      }
    };
  };

  const startSendingFrames = () => {
    if (frameIntervalRef.current) return;
    console.log("[CV] 프레임 전송 인터벌 시작.");
    frameIntervalRef.current = setInterval(sendVideoFrame, 200); // 200ms 간격
  };

  const stopSendingFrames = () => {
    if (frameIntervalRef.current) {
      // console.log("[CV] 프레임 전송 인터벌 중지."); // 너무 자주 호출될 수 있어 주석 처리
      clearInterval(frameIntervalRef.current);
      frameIntervalRef.current = null;
    }
  };

  const sendVideoFrame = () => {
    if (!cvWsRef.current || cvWsRef.current.readyState !== WebSocket.OPEN) return;

    const localParticipant = participants[myName];
    if (!localParticipant || !localParticipant.rtcPeer || !localParticipant.rtcPeer.peerConnection) {
      return; // WebRTC가 아직 준비되지 않았으면 조용히 반환
    }

    const peerConnection = localParticipant.rtcPeer.peerConnection;
    const senders = peerConnection.getSenders();
    const videoSender = senders.find(s => s.track && s.track.kind === 'video');

    if (!videoSender || !videoSender.track || videoSender.track.readyState === 'ended') {
      return;
    }
    
    const videoTrack = videoSender.track;
    const imageCapture = new ImageCapture(videoTrack);

    imageCapture.grabFrame()
      .then(imageBitmap => {
        const canvas = document.createElement('canvas');
        canvas.width = 320;
        canvas.height = 240;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(imageBitmap, 0, 0, canvas.width, canvas.height);
        const imageData = canvas.toDataURL('image/jpeg', 0.7);
        
        cvWsRef.current.send(JSON.stringify({
          type: 'video_frame',
          image: imageData,
          name: myName,
          room: roomName,
        }));
      })
      .catch((err) => {
        console.error('[CV Send] 프레임 캡처 오류:', err);
        stopSendingFrames(); // 오류 발생 시 전송 중단
      });
  };

  useEffect(() => {
    joinRoom();

    const timer = setTimeout(() => {
        connectToCvServer();
    }, 5000);

    return () => {
      clearTimeout(timer);
      stopSendingFrames();
      if (cvWsRef.current) {
        cvWsRef.current.close();
      }
    };
  }, [joinRoom]);

  // [수정된 부분] participants와 cvConnected 상태가 모두 준비되었을 때 프레임 전송을 시작합니다.
  useEffect(() => {
    const localParticipantReady = cvConnected && participants[myName] && participants[myName].rtcPeer;

    if (localParticipantReady) {
      console.log("[CV] WebRTC 및 CV 서버 준비 완료. 프레임 전송을 시작합니다.");
      startSendingFrames();
    }
    
    // 이 useEffect가 다시 실행될 때(연결이 끊기거나 참가자가 나갈 때) 인터벌을 정리합니다.
    return () => {
      stopSendingFrames();
    }
  }, [participants, cvConnected]);

  return (
    <div className="meeting-room" style={{ padding: "2rem" }}>
      <h2 className="room-title" style={{ fontSize: "1.5rem", fontWeight: "bold" }}>
        ROOM {roomName}
      </h2>
      <div id="participants" style={{ display: "flex", flexWrap: "wrap", gap: "16px", marginTop: "1.5rem" }}>
        {Object.entries(participants).map(([name, participant]) => (
          <ParticipantView
            key={name}
            name={name}
            isLocal={name === myName}
            participant={participant}
          />
        ))}
      </div>
      <div style={{ marginTop: "2rem", display: "flex", gap: "1rem" }}>
        <button onClick={toggleMic} style={{ padding: "0.5rem 1rem", backgroundColor: micOn ? "#6ca0dc" : "#bbb", color: "white", border: "none", borderRadius: "4px" }}>
          {micOn ? "Mic On" : "Mic Off"}
        </button>
        <button onClick={leaveRoom} style={{ padding: "0.5rem 1rem", backgroundColor: "tomato", color: "white", border: "none", borderRadius: "4px" }}>
          Leave Room
        </button>
        <div style={{ padding: "0.5rem 1rem", backgroundColor: cvConnected ? "#4CAF50" : "#9E9E9E", color: "white", borderRadius: "4px" }}>
          {cvConnected ? "CV 서버 연결됨" : "CV 서버 연결 중..."}
        </div>
      </div>
      {handDetected && (
        <div style={{ marginTop: "1rem", padding: "0.5rem", backgroundColor: "#FFC107", borderRadius: "4px", color: "#333" }}>
          손이 감지되었습니다!
        </div>
      )}
    </div>
  );
};

export default MeetingRoom;