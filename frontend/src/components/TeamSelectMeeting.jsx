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
  meetingStatus,
}) {
  const navigate = useNavigate();
  const toDateSafe = (v) => (v instanceof Date ? v : v ? new Date(v) : null);

  // ⏰ 시간 기준 상태(예정/종료/참여 가능) — 기존 status를 timeStatus로 명확히
  const timeStatus = useMemo(() => {
    const s = toDateSafe(start);
    const e = toDateSafe(end);
    const now = new Date();
    if (s && now < s) return "예정";
    if (e && now > e) return "종료";
    return "참여하기";
  }, [start, end]);

  // 👑 소유자 여부
  const userId = localStorage.getItem("userId");
  const isOwner = String(ownerId) === String(userId);

  // 🎨 버튼 스타일 프리셋
  const BUTTON_STYLES = {
    active: "bg-[#9BE5C8] text-[#065F46] hover:brightness-95",                // 참여/생성/입장 가능
    waiting: "bg-[#D8CFF7] text-[#4B3F72] hover:brightness-105 cursor-not-allowed", // 대기(비활성)
    ended: "bg-gray-300 text-gray-600 cursor-not-allowed",                    // 종료
  };

  // 🔘 버튼 구성(라벨/비활성/툴팁/스타일)
  const btn = useMemo(() => {
    // 0) 시간 우선: 예정/종료는 무조건 그대로 표시 + 비활성
    if (timeStatus !== "참여하기") {
      return {
        label: timeStatus,                                   // "예정" | "종료"
        disabled: true,
        style: timeStatus === "종료" ? BUTTON_STYLES.ended : BUTTON_STYLES.waiting,
      };
    }

    // 1) 시간상 참여 가능할 때만 상태/소유자 규칙 적용
    //    SCHEDULED + 소유자 → "방 생성하기" (활성, enterRoom과 동일 동작)
    if (meetingStatus === "SCHEDULED" && isOwner) {
      return { label: "방 생성하기", disabled: false, style: BUTTON_STYLES.active };
    }

    // 2) 비소유자
    if (!isOwner) {
      if (meetingStatus === "OPEN") {
        return { label: "방 입장하기", disabled: false, style: BUTTON_STYLES.active };
      }
      // OPEN 아님 → 비활성 + 툴팁
      return {
        label: "방 입장하기",
        disabled: true,
        style: BUTTON_STYLES.waiting,
        tooltip: "아직 호스트가 방을 생성하지 않았습니다.",
      };
    }

    // 3) 기본(소유자면서 OPEN 등): 참여하기
    return { label: "참여하기", disabled: false, style: BUTTON_STYLES.active };
  }, [timeStatus, meetingStatus, isOwner]);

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

        {/* 상태/행동 버튼 */}
        <button
          type="button"
          onClick={() => {
            if (!btn.disabled) enterRoom();
          }}
          disabled={btn.disabled}
          title={btn.tooltip ?? ""}
          className={`w-full rounded-xl px-4 py-3 text-sm font-bold transition-all duration-300 ${btn.style}`}
        >
          {btn.label}
        </button>
      </div>
    </div>
  );
}
