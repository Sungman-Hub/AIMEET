// ───────────────────────── src/pages/MeetingRoom.jsx
import React, { useEffect, useRef, useState, useCallback, useLayoutEffect } from "react";
import useGroupCall from "./useGroupCall.js";
import ParticipantView from "./ParticipantView.jsx";
import { useNavigate } from "react-router-dom";
import api from "@/apis/axiosInstance"; // STT 로그 전송용
import MicPickerModal from "../components/MicPickerModal.jsx";

import Mic from "@/assets/icon/mic_icon.svg";
import NoMic from "@/assets/icon/no_mic_icon.svg";
import Camera from "@/assets/icon/camera_icon.svg";
import NoCamera from "@/assets/icon/no_camera_icon.svg";
import Screen from "@/assets/icon/screen_icon.svg";
import NoScreen from "@/assets/icon/no_screen_icon.svg";
import Exit from "@/assets/icon/exit.svg";

const MeetingRoom = ({ token, myName, roomName, creatorId, title }) => {
  const VIDEO_SIZES = { FOCUS: { WIDTH: 700, HEIGHT: 394 }, THUMB: { WIDTH: 160, HEIGHT: 90 } };
  const GAP = 12, STRIP_TOP = 8, STRIP_GAP = 12, STRIP_SIDE_PAD = 48, STRIP_STAGE_GAP = 24;

  const {
    participants, micOn, cameraOn, isScreenSharing, joinRoom, leaveRoom,
    toggleMic, toggleCamera, toggleScreenShare, nickMap, switchMicDevice,
    sttSignal, broadcastStt, roomClosed, roomCloseReason
  } = useGroupCall(token, myName, roomName);

  const [focusedName, setFocusedName] = useState(null);
  const [thumbOffset, setThumbOffset] = useState(0);
  useEffect(() => { setThumbOffset(0); }, [focusedName]);

  const SpeechRecognition = typeof window !== "undefined"
    ? (window.SpeechRecognition || window.webkitSpeechRecognition)
    : null;

  const recognitionRef = useRef(null);
  const recOnRef = useRef(false);
  const [recOn, setRecOn] = useState(false);
  const isCreator = String(myName) === String(creatorId);
  const [notice, setNotice] = useState(null);
  const [recBusy, setRecBusy] = useState(false);
  const navigate = useNavigate();
  const noticeTimerRef = useRef(null); // 🔔 토스트 타이머(손들기 포함)

  const getDisplayName = useCallback((name) => nickMap?.[name] ?? name, [nickMap]);

  const handleExit = async () => {
    try {
      try { recognitionRef.current?.stop(); } catch {}
      setRecOn(false);
      if (!roomClosed) await leaveRoom();
    } finally {
      if (window.history && window.history.length > 1) navigate(-1);
      else navigate("/mypage");
    }
  };

  useEffect(() => { joinRoom(); }, []); // eslint-disable-line

  useEffect(() => {
    const FLAG = "hide-global-header";
    document.body.classList.add(FLAG);
    document.documentElement.classList.add(FLAG); // ← html에도 부착
    return () => {
      document.body.classList.remove(FLAG);
      document.documentElement.classList.remove(FLAG);
    };
  }, []);

  // 헤더 숨김(페이지 생명주기 동안만)
  useEffect(() => {
    const FLAG = "hide-global-header";
    document.body.classList.add(FLAG);
    return () => document.body.classList.remove(FLAG);
  }, []);

  const [micModalOpen, setMicModalOpen] = useState(false);
  const [preferredMicId, setPreferredMicId] = useState(() => localStorage.getItem("preferredMicId") || "");

  const prewarmMicForSTT = async (deviceId) => {
    try {
      const s = await navigator.mediaDevices.getUserMedia({
        audio: { deviceId: deviceId ? { exact: deviceId } : undefined },
        video: false,
      });
      s.getTracks().forEach(t => t.stop());
      return true;
    } catch { return false; }
  };

  const handleMicToggle = async (next) => { if (next) setMicModalOpen(true); else toggleMic(false); };

  const confirmMicChoice = async (deviceId) => {
    setMicModalOpen(false);
    setPreferredMicId(deviceId);
    localStorage.setItem("preferredMicId", deviceId);
    const ok = await switchMicDevice(deviceId);
    if (!ok) { alert("마이크 전환에 실패했습니다. 장치를 확인해주세요."); return; }
    await prewarmMicForSTT(deviceId);
    toggleMic(true);
  };

  // STT 인스턴스 준비
  useEffect(() => {
    if (!SpeechRecognition) { console.warn("Web Speech API 미지원 브라우저"); return; }
    const rec = new SpeechRecognition();
    rec.lang = "ko-KR"; rec.interimResults = false; rec.maxAlternatives = 1;

    rec.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript ?? "";
      if (!transcript) return;
      api.post("/stt-logs", { meetingId: roomName, sttText: transcript })
        .catch((e) => console.warn("STT 로그 전송 실패:", e?.message));
    };

    rec.onerror = (event) => {
      if (["not-allowed", "service-not-allowed"].includes(event?.error)) setRecOn(false);
    };

    rec.onend = () => {
      if (recOnRef.current) {
        setTimeout(() => { try { recognitionRef.current?.start(); } catch {} }, 150);
      }
    };

    recognitionRef.current = rec;
    return () => { try { recognitionRef.current?.stop(); } catch {} recognitionRef.current = null; };
  }, [SpeechRecognition, isCreator, roomName]);

  useEffect(() => { recOnRef.current = recOn; }, [recOn]);

  const toggleRecording = async () => {
    if (!isCreator) return;
    if (!SpeechRecognition) { alert("이 브라우저에서는 STT를 사용할 수 없습니다."); return; }
    if (recBusy) return;
    setRecBusy(true);
    try {
      if (recOn) { broadcastStt("stop"); await api.patch(`/meetings/${roomName}`, { isRecording: false }); }
      else { broadcastStt("start"); await api.patch(`/meetings/${roomName}`, { isRecording: true }); }
    } catch (e) {
      console.warn("isRecording PATCH 실패:", e?.message);
    } finally {
      setTimeout(() => setRecBusy(false), 200);
    }
  };

  useEffect(() => {
    if (!sttSignal) return;
    const { action, from } = sttSignal;
    const who = getDisplayName(from);

    if (action === "start") {
      setNotice(`${who}님이 녹음을 시작했습니다. 지금부터 녹음을 시작합니다.`);
      const preferred = localStorage.getItem("preferredMicId") || "";
      prewarmMicForSTT(preferred).finally(() => {
        try { recognitionRef.current?.start(); } catch { alert("녹음 자동 시작에 실패했습니다. 마이크 권한 또는 브라우저 설정을 확인해주세요."); }
        setRecOn(true);
      });
    } else if (action === "stop") {
      setNotice(`${who}님이 녹음을 중지했습니다.`);
      try { recognitionRef.current?.stop(); } catch {}
      setRecOn(false);
    }

    const t = setTimeout(() => setNotice(null), 2500);
    return () => clearTimeout(t);
  }, [sttSignal, getDisplayName]);

  useEffect(() => {
    if (!roomClosed) return;
    try { recognitionRef.current?.stop(); } catch {}
    setRecOn(false);
    setNotice(roomCloseReason || "회의가 종료되었습니다.");
    const t = setTimeout(() => {
      if (window.history && window.history.length > 1) navigate(-1);
      else navigate("/mypage");
    }, 1200);
    return () => clearTimeout(t);
  }, [roomClosed, roomCloseReason, navigate]);

  // 🔔 손들기 토스트 리스너
  useEffect(() => {
    const show = (msg) => {
      setNotice(msg);
      if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
      noticeTimerRef.current = setTimeout(() => setNotice(null), 3000);
    };
    const handler = (e) => {
      const d = e?.detail;
      const msg =
        (typeof d === "string" && d) ||
        d?.message ||
        d?.text ||
        (d?.user ? `${d.user}님이 손을 들었습니다.` : "손들기 감지");
      show(msg);
    };
    for (const target of [window, document]) {
      target.addEventListener("handRaiseToast", handler);
      target.addEventListener("handRaise", handler);
      target.addEventListener("gesture:handRaise", handler);
    }
    return () => {
      for (const target of [window, document]) {
        target.removeEventListener("handRaiseToast", handler);
        target.removeEventListener("handRaise", handler);
        target.removeEventListener("gesture:handRaise", handler);
      }
      if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    };
  }, []);

  // 참가자/레이아웃
  const entries = Object.entries(participants);
  const participantCount = entries.length;

  const stageRootRef = useRef(null);
  const [rootRect, setRootRect] = useState({ w: 0, h: 0 });

  useLayoutEffect(() => {
    const el = stageRootRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const cr = entry.contentRect;
      setRootRect({ w: cr.width, h: cr.height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const getNormalVideoSize = () => {
    if (participantCount === 1) return { w: 640, h: 360, cols: 1, rows: 1 };
    if (participantCount === 2) return { w: 480, h: 270, cols: 2, rows: 1 };
    if (participantCount <= 4) return { w: 400, h: 225, cols: 2, rows: 2 };
    if (participantCount <= 6) return { w: 320, h: 180, cols: 3, rows: 2 };
    if (participantCount <= 9) return { w: 280, h: 157, cols: 3, rows: 3 };
    return { w: 240, h: 135, cols: 4, rows: 3 };
  };

  const layoutMap = React.useMemo(() => {
    const map = new Map();
    const names = entries.map(([n]) => n);
    const rootW = rootRect.w || 0;
    const rootH = rootRect.h || 0;

    if (!rootW || !rootH || names.length === 0) {
      names.forEach((n, i) => map.set(n, { x: 0, y: 0, w: 1, h: 1, z: i === 0 ? 2 : 1 }));
      return map;
    }

    if (!focusedName) {
      const { w, h, cols, rows } = getNormalVideoSize();
      const gridW = cols * w + (cols - 1) * GAP;
      const gridH = rows * h + (rows - 1) * GAP;
      const startX = Math.max(0, (rootW - gridW) / 2);
      const startY = Math.max(0, (rootH - gridH) / 2);

      names.forEach((n, idx) => {
        const r = Math.floor(idx / cols);
        const c = idx % cols;
        const x = startX + c * (w + GAP);
        const y = startY + r * (h + GAP);
        map.set(n, { x, y, w, h, z: 1 });
      });
      return map;
    }

    // 포커스 모드
    const focusW = VIDEO_SIZES.FOCUS.WIDTH;
    const focusH = VIDEO_SIZES.FOCUS.HEIGHT;

    const stripY = STRIP_TOP;
    const stripH = VIDEO_SIZES.THUMB.HEIGHT;
    const stripX = STRIP_SIDE_PAD;
    const stripW = Math.max(0, rootW - STRIP_SIDE_PAD * 2);

    const stageTop = stripY + stripH + STRIP_STAGE_GAP;
    const availH = Math.max(0, rootH - stageTop);
    const focusX = Math.max(0, (rootW - focusW) / 2);
    const focusY = stageTop + Math.max(0, (availH - focusH) / 2);

    map.set(focusedName, { x: focusX, y: focusY, w: focusW, h: focusH, z: 3 });

    const others = names.filter((n) => n !== focusedName);
    const slotW = VIDEO_SIZES.THUMB.WIDTH;
    const slotH = VIDEO_SIZES.THUMB.HEIGHT;

    const perPage = Math.max(1, Math.floor((stripW + STRIP_GAP) / (slotW + STRIP_GAP)));
    const maxOffsetLocal = Math.max(0, others.length - perPage);
    const safeOffset = Math.min(Math.max(thumbOffset, 0), maxOffsetLocal);

    others.forEach((n, i) => {
      const visibleIdx = i - safeOffset;
      const x = stripX + visibleIdx * (slotW + STRIP_GAP);
      const y = stripY + (stripH - slotH) / 2;
      map.set(n, { x, y, w: slotW, h: slotH, z: 2 });
    });

    return map;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entries, rootRect, focusedName, thumbOffset]);

  const thumbs = entries.map(([n]) => n).filter((n) => n !== focusedName);
  const perPage = React.useMemo(() => {
    const w = rootRect.w || 0;
    const stripW = Math.max(0, w - STRIP_SIDE_PAD * 2);
    return Math.max(1, Math.floor((stripW + STRIP_GAP) / (VIDEO_SIZES.THUMB.WIDTH + STRIP_GAP)));
  }, [rootRect.w]);
  const maxOffset = Math.max(0, thumbs.length - perPage);

  return (
    <div className="meeting-room bg-gray-900 flex flex-col w-full h-[100dvh]">
      {notice && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-50 bg-gray-800 border border-gray-600 text-white px-6 py-3 rounded-lg shadow-xl backdrop-blur-sm">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse" />
            <span className="text-sm font-medium">{notice}</span>
          </div>
        </div>
      )}

      <div className="flex h-full min-h-0">
        {/* 좌측 사이드바 */}
        <aside className="w-80 bg-gray-800 border-r border-gray-700 flex flex-col min-h-0">
          <div className="p-6 border-b border-gray-700">
            <h1 className="text-lg font-semibold text-white mb-1">{title ?? `ROOM ${roomName}`}</h1>
            <p className="text-sm text-gray-400">참가자 {entries.length}명 • {recOn ? "녹음 중" : "녹음 안함"}</p>
          </div>

          {/* 참가자 목록 (어두운 스크롤 테마) */}
          <div className="flex-1 p-4 overflow-y-auto min-h-0 pr-2 dark-scroll" role="list" aria-label="참가자 목록">
            <h3 className="text-sm font-medium text-gray-300 mb-4">참가자 목록</h3>
            <div className="space-y-2">
              {entries.map(([name, participant]) => (
                <div key={name} className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-700 transition-colors">
                  <div className="w-8 h-8 bg-gray-600 rounded-full flex items-center justify-center">
                    <span className="text-xs font-medium">{getDisplayName(name).charAt(0).toUpperCase()}</span>
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-white">{getDisplayName(name)}</p>
                    <div className="flex gap-1">
                      {participant.micOn && <span className="text-xs text-green-400">마이크</span>}
                      {participant.cameraOn && <span className="text-xs text-blue-400">카메라</span>}
                    </div>
                  </div>
                  {name === myName && <span className="text-xs bg-blue-500 px-2 py-1 rounded-full">나</span>}
                </div>
              ))}
            </div>
          </div>

          {isCreator && (
            <div className="p-4 border-t border-gray-700">
              <button
                type="button"
                onClick={toggleRecording}
                disabled={recBusy}
                className={`w-full py-3 px-4 rounded-lg font-medium text-white transition-all duration-200 flex items-center justify-center gap-2
                   ${recOn ? "bg-red-600 hover:bg-red-700 shadow-red-500/20" : "bg-blue-600 hover:bg-blue-700 shadow-blue-500/20"} shadow-lg`}
                style={recBusy ? { opacity: 0.6, cursor: "not-allowed" } : undefined}
              >
                <div className={`w-3 h-3 rounded-full ${recOn ? "bg-white animate-pulse" : "bg-white"}`} />
                {recOn ? "녹음 중지" : "녹음시작하기"}
              </button>
            </div>
          )}

          <div className="p-4 border-t border-gray-700">
            <div className="grid grid-cols-2 gap-3">
              {/* 마이크 */}
              <button
                type="button"
                onClick={() => { if (micOn) toggleMic(false); else setMicModalOpen(true); }}
                className={`p-4 rounded-lg transition-all duration-200 flex items-center justify-center ${micOn ? "bg-green-600 hover:bg-green-700" : "bg-gray-600 hover:bg-gray-700"}`}
                title="마이크"
              >
                <img src={micOn ? Mic : NoMic} alt="Mic" className="w-6 h-6" />
              </button>

              {/* 카메라 */}
              <button
                type="button"
                onClick={() => toggleCamera(!cameraOn)}
                className={`p-4 rounded-lg transition-all duration-200 flex items-center justify-center ${cameraOn ? "bg-blue-600 hover:bg-blue-700" : "bg-gray-600 hover:bg-gray-700"}`}
                title="카메라"
              >
                <img src={cameraOn ? Camera : NoCamera} alt="Camera" className="w-6 h-6" />
              </button>

              {/* 화면 공유 — 요청대로 아이콘/색상 반전 */}
              <button
                type="button"
                onClick={() => toggleScreenShare(!isScreenSharing)}
                className={`p-4 rounded-lg transition-all duration-200 flex items-center justify-center ${
                  !isScreenSharing ? "bg-purple-600 hover:bg-purple-700" : "bg-gray-600 hover:bg-gray-700"
                }`}
                title={isScreenSharing ? "화면 공유 중지" : "화면 공유 시작"}
                aria-label={isScreenSharing ? "화면 공유 중지" : "화면 공유 시작"}
              >
                <img
                  src={!isScreenSharing ? Screen : NoScreen}
                  alt={isScreenSharing ? "Stop Screen Share" : "Start Screen Share"}
                  className="w-6 h-6"
                />
              </button>

              {/* 나가기 */}
              <button
                type="button"
                onClick={handleExit}
                className="p-4 rounded-lg bg-red-600 hover:bg-red-700 transition-all duration-200 flex items-center justify-center"
                title="나가기"
              >
                <img src={Exit} alt="Exit" className="w-6 h-6" />
              </button>
            </div>
          </div>
        </aside>

        {/* 메인 비디오 영역 */}
        <main className="flex-1 p-4 bg-black relative overflow-hidden min-h-0">
          <div ref={stageRootRef} className="relative w-full h-full overflow-hidden">
            {focusedName && thumbs.length > 0 && (
              <>
                <button
                  type="button"
                  className="absolute z-40 top-[8px] left-2 w-8 h-8 rounded-full bg-gray-700/80 hover:bg-gray-600 flex items-center justify-center"
                  onClick={() => setThumbOffset(p => Math.max(0, p - 1))}
                  disabled={thumbOffset <= 0}
                  aria-label="썸네일 왼쪽으로"
                >
                  <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                </button>
                <button
                  type="button"
                  className="absolute z-40 top-[8px] right-2 w-8 h-8 rounded-full bg-gray-700/80 hover:bg-gray-600 flex items-center justify-center"
                  onClick={() => setThumbOffset(p => Math.min(maxOffset, p + 1))}
                  disabled={thumbOffset >= maxOffset}
                  aria-label="썸네일 오른쪽으로"
                >
                  <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </>
            )}

            {entries.map(([name, participant]) => {
              const box = layoutMap.get(name) || { x: 0, y: 0, w: 1, h: 1, z: 1 };
              const isFocus = focusedName ? focusedName === name : false;

              return (
                <div
                  key={name}
                  className="absolute cursor-pointer select-none"
                  style={{
                    transform: `translate3d(${Math.round(box.x)}px, ${Math.round(box.y)}px, 0)`,
                    width: `${Math.round(box.w)}px`,
                    height: `${Math.round(box.h)}px`,
                    zIndex: box.z,
                    transition: "transform 180ms ease, width 180ms ease, height 180ms ease"
                  }}
                  onClick={() => { if (!focusedName || !isFocus) setFocusedName(name); else setFocusedName(null); }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      if (!focusedName || !isFocus) setFocusedName(name); else setFocusedName(null);
                    }
                  }}
                >
                  <div className={`relative w-full h-full rounded-lg overflow-hidden border hover:shadow ${isFocus ? "border-blue-500/70" : "border-gray-700/60"}`}>
                    <ParticipantView
                      name={name}
                      isLocal={name === myName}
                      participant={participant}
                      className="w-full h-full object-cover"
                    />
                    <div className="pointer-events-none absolute inset-x-0 bottom-0">
                      <div className={`bg-gradient-to-t from-black/60 via-black/10 to-transparent px-2 ${isFocus ? "pt-6 pb-1" : "pt-3 pb-0.5"}`}>
                        <span className={`text-white font-medium ${isFocus ? "text-base" : "text-[10px]"}`}>
                          {getDisplayName(name)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </main>
      </div>

      {/* 마이크 선택 모달 (흰 배경 대비 글자 보이도록) */}
      <div className="text-gray-900">
        <MicPickerModal
          open={micModalOpen}
          onClose={() => setMicModalOpen(false)}
          onConfirm={confirmMicChoice}
          defaultId={preferredMicId}
        />
      </div>

      <style>{`
        .dark-scroll{ scrollbar-width: thin; scrollbar-color: rgba(75,85,99,0.7) transparent; }
        .dark-scroll::-webkit-scrollbar{ width: 8px; }
        .dark-scroll::-webkit-scrollbar-thumb{ background: rgba(75,85,99,0.7); border-radius: 9999px; }
        .dark-scroll::-webkit-scrollbar-thumb:hover{ background: rgba(107,114,128,0.9); }
        .dark-scroll::-webkit-scrollbar-track{ background: transparent; }

        /* MeetingRoom에서만 헤더 숨김 + 페이지 스크롤 잠금 & 기본 여백 제거 */
        body.hide-global-header header,
        body.hide-global-header .global-header,
        body.hide-global-header #app-header { display: none !important; }

        html.hide-global-header,
        body.hide-global-header {
          margin: 0 !important;
          padding: 0 !important;
          height: 100%;
          overflow: hidden;            /* 페이지 스크롤 잠금 */
          background: #111827;         /* (선택) 바탕색 어둡게 */
        }

        /* 레이아웃 컨테이너가 상단 패딩을 가지고 있으면 제거 */
        body.hide-global-header .app-content,
        body.hide-global-header [data-app-content] { padding-top: 0 !important; }

        /* 앱 루트 높이를 뷰포트에 맞춤(프로젝트 구조에 맞게 하나만 맞아도 OK) */
        body.hide-global-header #root,
        body.hide-global-header .app-root,
        body.hide-global-header #app { height: 100dvh !important; }
      `}</style>
    </div>
  );
};

export default MeetingRoom;
