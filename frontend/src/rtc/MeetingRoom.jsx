// ───────────────────────── src/rtc/MeetingRoom.jsx
import React, { useEffect, useState } from "react";
import MeetingTools from "../components/MeetingTools";
import useGroupCall from "./useGroupCall.js";
import ParticipantView from "./ParticipantView.jsx";

/**
 * 전체 화상회의 방 컴포넌트
 *
 * – 화면공유 OFF ⇒ 참가자 수에 맞춰 자동 grid
 * – 화면공유 ON  ⇒ 아래쪽 ‘공유 화면’ 영역 + 위쪽 썸네일 슬라이드
 */
const MeetingRoom = ({ token, myName, roomName }) => {
  /* ──────────── WebRTC / signaling 관련 상태(useGroupCall 훅) */
  const {
    participants,
    micOn,
    cameraOn,          // ⭐ 새로 추출
    joinRoom,
    leaveRoom,
    toggleMic,
    toggleCamera,      // ⭐ 새로 추출
    isScreenSharing,
    sharingName,
    toggleScreenShare,
  } = useGroupCall(token, myName, roomName);

  /* ──────────── 화면공유 UI용 상태 */
  const sharing = Boolean(sharingName);
  const [visibleStartIdx, setStartIdx] = useState(0);
  const [visibleCount, setVisCount] = useState(4);

  /* 참가자 배열로 변환 */
  const participantEntries = Object.entries(participants); // [ [name, obj], … ]
  const nonSharedParticipants = participantEntries.filter(([name]) => name !== sharingName);
  const sharingParticipant = sharingName ? participants[sharingName] : null;

  /* 최초 입장 */
  useEffect(() => { joinRoom(); }, [joinRoom]);

  /* 창 크기에 따라 상단 썸네일 최대 개수 조절 */
  useEffect(() => {
    const handleResize = () => {
      const w = window.innerWidth;
      if (w > 1200) setVisCount(4);
      else if (w > 800) setVisCount(3);
      else if (w > 500) setVisCount(2);
      else setVisCount(1);
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  /* ──────────── 상단 슬라이드 좌우 이동(Horizontal Carousel) */
  const scrollLeft = () => setStartIdx(Math.max(0, visibleStartIdx - visibleCount));
  const scrollRight = () =>
    setStartIdx(
      Math.min(
        Math.max(nonSharedParticipants.length - visibleCount, 0),
        visibleStartIdx + visibleCount
      )
    );

  /* ──────────── 렌더링 ──────────── */
  return (
    <div className="meeting-room flex flex-col w-full h-full p-4 gap-4">
      {/* 방 제목 */}
      <h2 className="text-xl font-bold">ROOM {roomName}</h2>

      {/* ── (1) 화면공유 OFF → 그리드 레이아웃 ───────────────── */}
      {!sharing && (
        <>
          <div
            className="grid auto-rows-[1fr] grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-4 w-full h-full"
          >
            {participantEntries.map(([name, participant]) => (
              <div key={name} className="w-full aspect-video">
                <ParticipantView
                  name={name}
                  isLocal={name === myName}
                  participant={participant}
                />
              </div>
            ))}
          </div>

          {/* 공유 OFF 상태에도 도구 표시 */}
          <MeetingTools
            micOn={micOn}            // ⭐
            cameraOn={cameraOn}      // ⭐
            sharing={sharing}
            onToggleMic={toggleMic}
            onToggleCamera={toggleCamera}    // ⭐
            onToggleScreen={toggleScreenShare}
          />
        </>
      )}

      {/* ── (2) 화면공유 ON → 상단 썸네일 + 하단 큰 공유창 ──── */}
      {sharing && (
        <>
          {/* 상단 썸네일 슬라이드 */}
          <div className="flex items-center justify-center gap-4 relative">
            {visibleStartIdx > 0 && (
              <button
                onClick={scrollLeft}
                className="absolute left-0 px-2 py-1 bg-white border rounded-full shadow"
              >
                ◀
              </button>
            )}

            <div className="flex gap-4 overflow-hidden">
              {nonSharedParticipants
                .slice(visibleStartIdx, visibleStartIdx + visibleCount)
                .map(([name, participant]) => (
                  <ParticipantView
                    key={name}
                    name={name}
                    isLocal={name === myName}
                    participant={participant}
                    small
                  />
                ))}
            </div>

            {visibleStartIdx + visibleCount < nonSharedParticipants.length && (
              <button
                onClick={scrollRight}
                className="absolute right-0 px-2 py-1 bg-white border rounded-full shadow"
              >
                ▶
              </button>
            )}
          </div>

          {/* 하단 – 실제 공유 화면 */}
          <div className="w-full flex-1 rounded-xl overflow-hidden">
            {sharingParticipant ? (
              <ParticipantView
                key={`${sharingName}-screen`}
                name={sharingName}
                isLocal={sharingName === myName}
                participant={sharingParticipant}
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-black text-white text-2xl">
                Screen&nbsp;Share&nbsp;Placeholder
              </div>
            )}
          </div>

          {/* 공유 ON 상태에서도 도구 표시 */}
          <MeetingTools
            micOn={micOn}           // ⭐
            cameraOn={cameraOn}     // ⭐
            sharing={sharing}
            onToggleMic={toggleMic}
            onToggleCamera={toggleCamera}   // ⭐
            onToggleScreen={toggleScreenShare}
          />
        </>
      )}

      {/* ──────────── 기본 컨트롤(마이크·퇴장) ──────────── */}
      <div className="flex gap-2 mt-4">
        <button
          onClick={toggleMic}
          className={`px-4 py-2 rounded text-white ${micOn ? "bg-blue-500" : "bg-gray-400"
            }`}
        >
          {micOn ? "Mic On" : "Mic Off"}
        </button>
        <button
          onClick={leaveRoom}
          className="px-4 py-2 bg-red-500 rounded text-white"
        >
          Leave Room
        </button>
      </div>
    </div>
  );
};

export default MeetingRoom;
