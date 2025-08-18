import React, { useEffect, useRef } from "react";
import { useParams } from "react-router-dom";
import { useGroupCall } from "@/hooks/useGroupCall";

/**
 * /teams/:teamId/meetings/:meetingId 라우트용 화상회의 페이지
 */
const MeetingRoom = () => {
  /* ---------- URL 파라미터 ---------- */
  const { teamId, meetingId } = useParams();

  /* ---------- 사용자 정보 ---------- */
  const userName =
    localStorage.getItem("nickname") || localStorage.getItem("email") || "Guest";

  /* ---------- 그룹콜 훅 ---------- */
  const localVideoRef  = useRef(null);
  const { join, remotes } = useGroupCall(meetingId, userName);

  /* ---------- 최초 1회 방 입장 ---------- */
  useEffect(() => {
    if (localVideoRef.current) join(localVideoRef.current);
  }, []);

  /* ---------- 렌더 ---------- */
  return (
    <div className="flex flex-col items-center min-h-screen bg-gray-100 p-6">
      <h1 className="text-2xl font-bold mb-4">
        Team&nbsp;{teamId} &middot; Meeting&nbsp;{meetingId}
      </h1>

      {/* 로컬 비디오 */}
      <video
        ref={localVideoRef}
        autoPlay
        muted
        playsInline
        className="w-64 h-48 bg-black rounded-lg shadow-md mb-6"
      />

      {/* 원격 비디오들 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
        {remotes.map(({ name, ref }) => (
          <div key={name} className="flex flex-col items-center">
            <video
              ref={ref}
              autoPlay
              playsInline
              className="w-64 h-48 bg-black rounded-lg shadow"
            />
            <span className="mt-2 text-sm font-medium">{name}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default MeetingRoom;
