// ───────────────────────── src/pages/MeetingRoom.jsx
import React, { useEffect, useRef, useState } from "react";
import MeetingTools from "../components/MeetingTools";
import useGroupCall from "./useGroupCall.js";
import ParticipantView from "./ParticipantView.jsx";
import { useNavigate } from "react-router-dom";
import api from "@/apis/axiosInstance"; // STT 로그 전송용
import MicPickerModal from "../components/MicPickerModal.jsx";
/**
 * – 단일 그리드에서 레이아웃만 바꿔 스포트라이트(확대) 연출
 * – ParticipantView는 절대 언마운트되지 않도록 key={name} 고정
 * – 닉네임은 영상 내부 하단 오버레이로 항상 표시
 * – 방장(creatorId)에게만 '녹음 시작하기' 버튼 표시 → Web Speech API로 STT
 */
const MeetingRoom = ({ token, myName, roomName, creatorId, title }) => {
  const {
    participants,
    micOn,
    cameraOn,
    isScreenSharing,     // 레이아웃엔 영향 X (도구 상태만)
    joinRoom,
    leaveRoom,
    toggleMic,
    toggleCamera,
    toggleScreenShare,
    nickMap,             // A안: useGroupCall에서 내려온 닉네임 맵
  } = useGroupCall(token, myName, roomName);
  const [focusedName, setFocusedName] = useState(null);
  
  // CV 서버 연결 관련 상태
  const cvWsRef = useRef(null);
  const [cvConnected, setCvConnected] = useState(false);
  const [handDetected, setHandDetected] = useState(false);
  const frameIntervalRef = useRef(null);
  // ─────────── STT (SpeechRecognition) 상태/참조
  const SpeechRecognition = typeof window !== "undefined"
    ? (window.SpeechRecognition || window.webkitSpeechRecognition)
    : null;
  const recognitionRef = useRef(null);   // recognition 인스턴스
  const recOnRef = useRef(false);  // 최신 녹음 상태 ref
  const [recOn, setRecOn] = useState(false); // UI 상태용
  const isCreator = String(myName) === String(creatorId);
  const navigate = useNavigate();
  const handleExit = async () => {
    try {
      // STT 중이면 먼저 중지
      try { recognitionRef.current?.stop(); } catch { /* 오류 무시 */ }
      setRecOn(false);
      await leaveRoom(); // 캡처/연결 완전 정리 대기
    } finally {
      if (window.history && window.history.length > 1) navigate(-1);
      else navigate("/mypage");
    }
  };
  // 방 입장
  useEffect(() => { 
    joinRoom(); 
    
    // CV 서버 연결 (5초 지연)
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
  }, []);  // eslint-disable-line
  const [micModalOpen, setMicModalOpen] = useState(false);
  const [preferredMicId, setPreferredMicId] = useState(
    () => localStorage.getItem("preferredMicId") || ""
  );
  // STT가 이 장치를 쓰도록 ‘예열’ (SpeechRecognition은 deviceId 지정 불가 → 예열로 고정)
  const prewarmMicForSTT = async (deviceId) => {
    try {
      const constraints = {
        audio: deviceId ? { deviceId: { exact: deviceId } } : true,
        video: false,
      };
      const s = await navigator.mediaDevices.getUserMedia(constraints);
      s.getTracks().forEach(t => t.stop());
      return true;
    } catch {
      return false;
    }
  };
  // MeetingTools에 내려줄 Mic 토글 래퍼
  const { switchMicDevice } = useGroupCall(token, myName, roomName); // 이미 위에서 받아왔다면 생략
  const handleMicToggle = async (next) => {
    if (next) {
      setMicModalOpen(true); // 켜기 → 장치 선택
    } else {
      toggleMic(false);      // 끄기는 바로
    }
  };
  // 모달에서 "적용하고 켜기"
  const confirmMicChoice = async (deviceId) => {
    setMicModalOpen(false);
    setPreferredMicId(deviceId);
    localStorage.setItem("preferredMicId", deviceId);
    // 1) WebRTC 오디오 트랙 교체
    const ok = await switchMicDevice(deviceId);
    if (!ok) {
      alert("마이크 전환에 실패했습니다. 장치를 확인해주세요.");
      return;
    }
    // 2) (선택) STT도 이 장치로 들어오도록 예열
    await prewarmMicForSTT(deviceId);
    // 3) 실제 Mic 켜기
    toggleMic(true);
  };
  // STT 인스턴스 준비
  useEffect(() => {
    if (!isCreator) return; // 방장만 생성
    if (!SpeechRecognition) {
      console.warn("Web Speech API 미지원 브라우저");
      return;
    }
    const rec = new SpeechRecognition();
    rec.lang = "ko-KR";
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    // rec.continuous = true; // 필요 시 연속 인식
    rec.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript ?? "";
      if (!transcript) return;
      console.log(`📝 STT: ${transcript}`);
      // 회의 ID와 함께 로그 전송 (roomName을 meetingId로 사용)
      api.post("/stt-logs", { meetingId: roomName, sttText: transcript })
        .catch((e) => console.warn("STT 로그 전송 실패:", e?.message));
    };
    rec.onerror = (event) => {
      console.log("❌ STT 오류:", event?.error);
      // 치명적 오류면 끄기
      if (["not-allowed", "service-not-allowed"].includes(event?.error)) {
        setRecOn(false);
      }
    };
    rec.onend = () => {
      // 연속 녹음: onend 후 재시작
      if (recOnRef.current) {
        setTimeout(() => {
          try { recognitionRef.current?.start(); } catch { /* noop */ }
        }, 150);
      } else {
        console.log("🎙 STT 종료");
      }
    };
    recognitionRef.current = rec;
    // 언마운트 시 정리
    return () => {
      try { recognitionRef.current?.stop(); } catch { }
      recognitionRef.current = null;
    };
  }, [SpeechRecognition, isCreator, roomName]);
  // recOn → ref 동기화
  useEffect(() => {
    recOnRef.current = recOn;
  }, [recOn]);
  
  // CV 서버 연결 함수
  const connectToCvServer = () => {
    console.log("[CV] CV 서버 연결 시도...");
    // 서버 IP를 localhost로 고정 (개발 환경)
    // 보안 연결(wss)이 실패하면 비보안 연결(ws)로 시도
    const serverIP = "localhost";
    const wsUrl = `ws://${serverIP}:3000`;
    
    const ws = new WebSocket(wsUrl);
    cvWsRef.current = ws;
    ws.onopen = () => {
      console.log(`[CV] WebSocket 연결 성공: ${wsUrl}`);
      setCvConnected(true);
      ws.send(JSON.stringify({ type: 'join', name: myName, room: roomName }));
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
      } catch {
        // 메시지 처리 오류 무시
      }
    };
  };
  
  const stopSendingFrames = () => {
    if (frameIntervalRef.current) {
      clearInterval(frameIntervalRef.current);
      frameIntervalRef.current = null;
    }
    };

  // participants와 cvConnected 상태가 모두 준비되었을 때 프레임 전송을 시작
  useEffect(() => {
    // 비디오 프레임 전송 함수
    const sendVideoFrameInner = () => {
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
          
          if (cvWsRef.current && cvWsRef.current.readyState === WebSocket.OPEN) {
            cvWsRef.current.send(JSON.stringify({
              type: 'video_frame',
              image: imageData,
              name: myName,
              room: roomName,
            }));
          }
        })
        .catch((err) => {
          console.error('[CV Send] 프레임 캡처 오류:', err);
          stopSendingFrames(); // 오류 발생 시 전송 중단
        });
    };
    
    // 프레임 전송 시작 함수
    const startSendingFrames = () => {
      if (frameIntervalRef.current) return;
      console.log("[CV] 프레임 전송 인터벌 시작.");
      frameIntervalRef.current = setInterval(sendVideoFrameInner, 200); // 200ms 간격
    };
    
    const localParticipantReady = cvConnected && participants[myName] && participants[myName].rtcPeer;
    if (localParticipantReady) {
      console.log("[CV] WebRTC 및 CV 서버 준비 완료. 프레임 전송을 시작합니다.");
      startSendingFrames();
    }
    
    return () => {
      stopSendingFrames();
    };
  }, [participants, cvConnected, myName, roomName]);
  // 녹음 토글
  const toggleRecording = () => {
    if (!isCreator) return;
    if (!recognitionRef.current) {
      alert("이 브라우저에서는 STT를 사용할 수 없습니다.");
      return;
    }
    try {
      if (recOn) recognitionRef.current.stop();
      else recognitionRef.current.start();
      setRecOn((prev) => !prev);
    } catch (e) {
      console.warn("STT 토글 실패:", e?.message);
    }
  };
  const entries = Object.entries(participants); // [ [name, participant], ... ]
  const getDisplayName = (name) => nickMap?.[name] ?? name;
  // 포커스 여부에 따라 그리드 구성만 변경 (컴포넌트는 동일 인스턴스 유지)
  const gridClass = focusedName
    ? "grid w-full h-full gap-3 grid-cols-[repeat(auto-fit,minmax(160px,1fr))] grid-rows-[auto_1fr]"
    : "grid w-full h-full gap-4 grid-cols-[repeat(auto-fit,minmax(240px,1fr))] auto-rows-[1fr]";
  return (
    <div className="meeting-room flex flex-col w-full h-full p-4 gap-4">
      {/* 타이틀 + (방장 전용) 녹음 버튼 */}
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">
          {title ?? `ROOM ${roomName}`}
        </h2>
        {isCreator && (
          <button
            type="button"
            onClick={toggleRecording}
            className={`px-3 py-1.5 rounded-lg text-white text-sm font-semibold transition
              ${recOn ? "bg-red-600 hover:bg-red-700" : "bg-green-600 hover:bg-green-700"}`}
            title={recOn ? "녹음 중지" : "녹음 시작하기"}
          >
            {recOn ? "녹음 중지" : "녹음 시작하기"}
          </button>
        )}
      </div>
      {/* 하나의 그리드만 유지 → ParticipantView 언마운트 없음 */}
      <div className={gridClass}>
        {entries.map(([name, participant]) => {
          const isFocused = focusedName === name;
          const tileClass = focusedName
            ? (isFocused
              ? "row-start-2 col-span-full h-full"
              : "row-start-1 h-28")
            : "aspect-video";
          const captionTextClass = isFocused
            ? "text-sm md:text-base"
            : "text-[10px] md:text-xs";
          return (
            <div
              key={name} // ✔️ 동일 key 유지
              className={`w-full ${tileClass} cursor-pointer`}
              onClick={() => setFocusedName(isFocused ? null : name)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ")
                  setFocusedName(isFocused ? null : name);
              }}
            >
              {/* 비디오 컨테이너 */}
              <div className="relative w-full h-full rounded-lg overflow-hidden border hover:shadow">
                {/* 실제 비디오 */}
                <ParticipantView
                  name={name}
                  isLocal={name === myName}
                  participant={participant}
                />
                {/* 닉네임: 항상 보이는 하단 오버레이 */}
                <div className="pointer-events-none absolute inset-x-0 bottom-0">
                  <div className="bg-gradient-to-t from-black/60 via-black/10 to-transparent px-2 pt-6 pb-1">
                    <span className={`text-white font-medium ${captionTextClass}`}>
                      {getDisplayName(name)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      {/* 미팅 도구 (상태만 표시/토글) */}
      <MeetingTools
        sharing={!!isScreenSharing}
        setSharing={toggleScreenShare}
        onMic={micOn}
        setOnMic={handleMicToggle}
        onCamera={cameraOn}
        setOnCamera={toggleCamera}
        onExit={handleExit}
      />
      <MicPickerModal
        open={micModalOpen}
        onClose={() => setMicModalOpen(false)}
        onConfirm={confirmMicChoice}
        defaultId={preferredMicId}
      />
      
      {/* CV 서버 연결 상태 및 손 감지 표시 */}
      <div className="absolute bottom-4 right-4 flex flex-col gap-2">
        <div className={`px-3 py-2 rounded-lg text-white text-sm font-medium ${cvConnected ? 'bg-green-600' : 'bg-gray-500'}`}>
          {cvConnected ? 'CV 서버 연결됨' : 'CV 서버 연결 중...'}
        </div>
        {handDetected && (
          <div className="px-3 py-2 rounded-lg bg-yellow-500 text-white text-sm font-medium">
            손이 감지되었습니다!
          </div>
        )}
      </div>
    </div>
  );
};
export default MeetingRoom;