// ───────────────────────── src/pages/MeetingRoom.jsx
import React, { useEffect, useRef, useState, useCallback } from "react";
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
    switchMicDevice,
    sttSignal,
    broadcastStt,
    roomClosed,
    roomCloseReason
  } = useGroupCall(token, myName, roomName);
  const [focusedName, setFocusedName] = useState(null);
  // ─────────── STT (SpeechRecognition) 상태/참조
  const SpeechRecognition = typeof window !== "undefined"
    ? (window.SpeechRecognition || window.webkitSpeechRecognition)
    : null;
  const recognitionRef = useRef(null);   // recognition 인스턴스
  const recOnRef = useRef(false);  // 최신 녹음 상태 ref
  const [recOn, setRecOn] = useState(false); // UI 상태용
  const isCreator = String(myName) === String(creatorId);
  const [notice, setNotice] = useState(null);
  const [recBusy, setRecBusy] = useState(false);
  const navigate = useNavigate();
  // 닉네임 표시 유틸은 의존성 배열에서 참조되므로 위쪽에 선언
  const getDisplayName = useCallback((name) => nickMap?.[name] ?? name, [nickMap]);
  const handleExit = async () => {
    try {
      // STT 중이면 먼저 중지
      try { recognitionRef.current?.stop(); } catch { /* noop */ }
      setRecOn(false);
      if (!roomClosed) {
        await leaveRoom(); // 서버가 이미 닫은 상태면 중복 호출 방지
      }
    } finally {
      if (window.history && window.history.length > 1) navigate(-1);
      else navigate("/mypage");
    }
  };
  // 방 입장
  useEffect(() => { joinRoom(); }, []); // eslint-disable-line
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
      const s = await navigator.mediaDevices.getUserMedia({
        audio: { deviceId: id ? { exact: id } : undefined },
        video: false,                // ← 반드시 명시
      });
      s.getTracks().forEach(t => t.stop());
      return true;
    } catch {
      return false;
    }
  };
  // MeetingTools에 내려줄 Mic 토글 래퍼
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
      try { recognitionRef.current?.stop(); } catch { /* noop */ }
      recognitionRef.current = null;
    };
  }, [SpeechRecognition, isCreator, roomName]);
  // recOn → ref 동기화
  useEffect(() => {
    recOnRef.current = recOn;
  }, [recOn]);
  // 녹음 토글
  const toggleRecording = async () => {
    if (!isCreator) return;
    if (!SpeechRecognition) {
      alert("이 브라우저에서는 STT를 사용할 수 없습니다.");
      return;
    }
    if (recBusy) return;

    setRecBusy(true);
    try {
      if (recOn) {
        // 1) 모두에게 중지 브로드캐스트
        broadcastStt("stop");
        // 2) 서버 상태 패치
        await api.patch(`/meetings/${roomName}`, { isRecording: false });
      } else {
        broadcastStt("start");
        await api.patch(`/meetings/${roomName}`, { isRecording: true });
      }
    } catch (e) {
      console.warn("isRecording PATCH 실패:", e?.message);
      // 필요 시 여기에 사용자 알림 추가
    } finally {
      // 서버 브로드캐스트 수신 → sttSignal에서 recOn이 바뀝니다.
      setTimeout(() => setRecBusy(false), 200);
    }
  };
  useEffect(() => {
    if (!sttSignal) return;
    const { action, from } = sttSignal;
    const who = getDisplayName(from);
    if (action === "start") {
      setNotice(`${who}님이 녹음을 시작했습니다. 지금부터 녹음을 시작합니다.`);
      // 선호 마이크가 있으면 예열(선택): STT 입력이 해당 장치로 들어오도록
      const preferred = localStorage.getItem("preferredMicId") || "";
      prewarmMicForSTT(preferred)
        .catch(() => { })
        .finally(() => {
          try {
            recognitionRef.current?.start();
            setRecOn(true);
          } catch (e) {
            console.warn("STT 자동 시작 실패:", e?.message);
            // 일부 브라우저는 사용자 제스처 요구 → 실패 시 안내
            alert("녹음 자동 시작에 실패했습니다. 마이크 권한 또는 브라우저 설정을 확인해주세요.");
          }
        });
    } else if (action === "stop") {
      setNotice(`${who}님이 녹음을 중지했습니다.`);
      try { recognitionRef.current?.stop(); } catch { /* noop */ }
      setRecOn(false);
    }
    const t = setTimeout(() => setNotice(null), 2500);
    return () => clearTimeout(t);
  }, [sttSignal, getDisplayName]);
  // 서버에서 방 종료(roomClosed) 통지 오면: STT 정리 → 안내 → 페이지 이동
  useEffect(() => {
    if (!roomClosed) return;
    try { recognitionRef.current?.stop(); } catch { /* noop */ }
    setRecOn(false);
    setNotice(roomCloseReason || "회의가 종료되었습니다.");
    const t = setTimeout(() => {
      if (window.history && window.history.length > 1) navigate(-1);
      else navigate("/mypage");
    }, 1200);
    return () => clearTimeout(t);
  }, [roomClosed, roomCloseReason, navigate]);

  // 두 손 감지 발언권 요청 토스트 이벤트 수신
  useEffect(() => {
    const handleHandRaiseToast = (event) => {
      const { message } = event.detail;
      setNotice(message);
      setTimeout(() => setNotice(null), 3000);
    };

    window.addEventListener('handRaiseToast', handleHandRaiseToast);

    return () => {
      window.removeEventListener('handRaiseToast', handleHandRaiseToast);
    };
  }, []);
  const entries = Object.entries(participants); // [ [name, participant], ... ]
  // 포커스 여부에 따라 그리드 구성만 변경 (컴포넌트는 동일 인스턴스 유지)
  const gridClass = focusedName
    ? "grid w-full h-full gap-3 grid-cols-[repeat(auto-fit,minmax(160px,1fr))] grid-rows-[auto_1fr]"
    : "grid w-full h-full gap-4 grid-cols-[repeat(auto-fit,minmax(240px,1fr))] auto-rows-[1fr]";
  return (
    <div className="meeting-room flex flex-col w-full h-full p-4 gap-4">
      {notice && (
        <div className="fixed top-3 right-3 z-50 rounded-md bg-black/80 text-white px-3 py-2 text-sm shadow">
          {notice}
        </div>
      )}
      {/* 타이틀 + (방장 전용) 녹음 버튼 */}
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">
          {title ?? `ROOM ${roomName}`}
        </h2>
        {isCreator && (
          <button
            type="button"
            onClick={toggleRecording}
            disabled={recBusy}
            className={`px-3 py-1.5 rounded-lg text-white text-sm font-semibold transition
               ${recOn ? "bg-red-600 hover:bg-red-700" : "bg-green-600 hover:bg-green-700"}`}
            style={recBusy ? { opacity: 0.6, cursor: "not-allowed" } : undefined}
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
    </div>
  );
};
export default MeetingRoom;