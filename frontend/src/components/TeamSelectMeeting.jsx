import React, { useMemo } from "react";
import { ZoomIn } from "lucide-react";
import { useNavigate } from "react-router-dom";

export default function TeamSelectMeeting({
  title,
  time,
  owner,
  ownerId,
  start,
  end,
  teamId,
  meetingId,
}) {
  const navigate = useNavigate();
  const toDateSafe = (v) => (v instanceof Date ? v : v ? new Date(v) : null);

  const status = useMemo(() => {
    const s = toDateSafe(start);
    const e = toDateSafe(end);
    const now = new Date();
    if (s && now < s) return "예정";
    if (e && now > e) return "종료";
    return "참여하기";
  }, [start, end]);

  const statusBtnClass = {
    참여하기: "bg-[#9BE5C8] text-[#065F46] hover:brightness-95", // 민트
    예정: "bg-[#D8CFF7] text-[#4B3F72] hover:brightness-105 cursor-not-allowed", // 연한 보라
    종료: "bg-gray-300 text-gray-600 cursor-not-allowed", // 회색
  }[status];

const enterRoom = () => {
  const token = localStorage.getItem("accessToken");
  const myName = localStorage.getItem("userId");
  const roomName = meetingId;
  const creatorId = ownerId;

  navigate("/meeting/room", {
    state: { token, myName, roomName, creatorId, title },
  });
};

  return (
    <div className="pb-2 group relative overflow-hidden rounded-2xl border border-purple-100/50 bg-gradient-to-br from-white via-blue-50/30 to-purple-50/20 p-5 shadow-sm transition-all duration-300 hover:shadow-lg backdrop-blur-sm">
      <div className="absolute inset-0" />
      <div className="relative z-10">
        <div className="mb-3 flex items-center gap-3">
          <button
            type="button"
            onClick={() =>
              navigate(`/teams/${teamId}/meetingMinutes/${meetingId}`)
            }
            className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#A594E0] to-[#8B74C9] shadow-lg transition-transform hover:scale-110"
            aria-label="회의록 상세 보기"
          >
            <ZoomIn className="h-4 w-4 text-white" />
          </button>
          <div className="font-bold text-gray-800 text-sm leading-tight">
            {title}
          </div>
        </div>

        <div className="mb-2 text-sm font-medium text-gray-600 bg-white/60 rounded-lg px-3 py-1 inline-block">
          {time}
        </div>

        <div className="mb-4 text-sm text-gray-600">
          <span className="font-semibold text-gray-700">담당자</span>{" "}
          <span className="text-[#8B74C9] font-medium">{owner ?? "-"}</span>
        </div>

        {/* 상태 버튼 */}
        <button
          type="button"
          onClick={() => {
            if (status === "참여하기") {
              enterRoom();
            }
          }}
          disabled={status !== "참여하기"}
          className={`w-full rounded-xl px-4 py-3 text-sm font-bold transition-all duration-300 ${statusBtnClass}`}
        >
          {status}
        </button>
      </div>
    </div>
  );
}
