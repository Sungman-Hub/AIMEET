import { Crown } from "lucide-react";
import { Button } from "@/components/Button";

export default function MemberRow({
  isLeader,
  name,
  email,
  avatar,
  mode, // "kick" | "request"
  teamMemberId,
  joinedAt,
  onKick,
  onAccept,
  onRefuse,
  className = "",
}) {
  const joinedLabel = (() => {
    if (mode !== "kick" || !joinedAt) return "";
    const d = new Date(joinedAt);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `가입일 : ${y}/${m}/${day}`;
  })();

  return (
    <div
      className={[
        "group relative flex items-center gap-4 rounded-2xl",
        // 카드 스타일
        "border border-purple-100/60 bg-white/90 backdrop-blur",
        "shadow-sm hover:shadow-md transition-all duration-300",
        // 패딩/간격
        "px-4 py-3 md:px-5 md:py-4",
        // 호버 시 미세한 떠오름 + 보라 하이라이트
        "hover:-translate-y-[1px] hover:border-[#A594E0]/50",
        className,
      ].join(" ")}
    >
      {/* 보라 그라디언트 라이트 */}
      <div className="pointer-events-none absolute inset-0 rounded-2xl bg-gradient-to-r from-[#F5F1FF] via-transparent to-[#F3F6FF] opacity-0 group-hover:opacity-100 transition-opacity"></div>

      {/* 아바타 */}
      <div className="relative shrink-0">
        <img
          src={avatar}
          alt="member"
          className="h-11 w-11 md:h-12 md:w-12 rounded-full object-cover ring-2 ring-purple-100 group-hover:ring-[#A594E0]/50 transition-all"
          onError={(e) => (e.currentTarget.src = "/default-profile.png")}
        />
        {isLeader && (
          <div className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-br from-yellow-400 to-orange-500 shadow-md">
            <Crown className="h-3 w-3 text-white" />
          </div>
        )}
      </div>

      {/* 정보 */}
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center gap-2">
          <span className="truncate text-sm md:text-[14px] font-semibold text-gray-800">
            {name}
          </span>
        </div>

        <div className="mt-0.5 flex items-center gap-2">
          {joinedLabel && (
            <span className="hidden md:inline-block text-[11px] text-gray-400">
              {joinedLabel}
            </span>
          )}
        </div>
      </div>

      {/* 액션들 */}
      {mode === "kick" && onKick && (
        <Button
          size="sm"
          variant="lavender"
          className="h-8 px-3 text-xs font-semibold shrink-0 hover:shadow"
          onClick={() => onKick(teamMemberId)}
        >
          내보내기
        </Button>
      )}

      {mode === "request" && (onAccept || onRefuse) && (
        <div className="flex gap-2 shrink-0">
          {onAccept && (
            <Button
              size="sm"
              variant="lavender"
              className="h-8 px-3 text-xs font-semibold hover:shadow"
              onClick={() => onAccept(teamMemberId)}
            >
              승인
            </Button>
          )}
          {onRefuse && (
            <Button
              size="sm"
              variant="outline"
              className="h-8 px-3 text-xs font-semibold hover:shadow"
              onClick={() => onRefuse(teamMemberId)}
            >
              거절
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
