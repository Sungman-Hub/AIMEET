import React, { useEffect, useState } from "react";
import { Crown } from "lucide-react";
import { Button } from "@/components/Button";

export default function MemberRow({
  isLeader,
  name,
  avatar,
  kickedButton,
  mode, // "kick" | "request"
  email,
  teamMemberId,
  joinedAt,
  onKick,
  onAccept,
  onRefuse,
  onDelegate,
  onClickRow,
  className = "",
}) {
  const [openConfirm, setOpenConfirm] = useState(false);

  // ESC 닫기 + 스크롤 락
  useEffect(() => {
    if (!openConfirm) return;
    const onKey = (e) => e.key === "Escape" && setOpenConfirm(false);
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [openConfirm]);

  const handleConfirm = () => {
    onKick?.(teamMemberId);
    setOpenConfirm(false);
  };

  return (
    <>
      <div
        className={[
          "pb-1 group relative flex items-center gap-4 rounded-2xl",
          // 카드 스타일
          "border border-purple-100/60 bg-white/90 backdrop-blur",
          "shadow-sm hover:shadow-md transition-all duration-300",
          // 패딩/간격
          "px-4 py-3 md:px-5 md:py-4",
          // 호버 시 미세한 떠오름 + 보라 하이라이트
          "hover:border-[#A594E0]/50",
          className,
        ].join(" ")}
      >
        {/* 보라 그라디언트 라이트 */}
        <div className="pointer-events-none absolute inset-0 rounded-2xl"></div>

        {/* 아바타 */}
        <div className="relative shrink-0">
          <img
            src={avatar}
            alt="member"
            className="h-11 w-11 md:h-12 md:w-12 rounded-full object-cover ring-1 ring-purple-100 group-hover:ring-[#A594E0]/50 transition-all"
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
            {email && (
              <span className="hidden md:inline-block text-[11px] text-gray-400">
                {email}
              </span>
            )}
          </div>
        </div>

        {/* 액션들 */}
        {mode === "kick" && onKick && kickedButton && (
          <Button
            size="sm"
            variant="lavender"
            className="h-8 px-3 text-xs font-semibold shrink-0 hover:shadow"
            onClick={() => setOpenConfirm(true)}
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

        {mode === "delegate" && (
          <Button
            size="sm"
            variant="outline"
            className="h-8 px-3 text-xs font-semibold hover:shadow"
            onClick={(e) => {
              e.stopPropagation();
              onDelegate?.();
            }}
          >
            위임
          </Button>
        )}
      </div>

      {/* 확인 모달 */}
      {openConfirm && (
        <div
          className="fixed inset-0 z-[1000] flex items-center justify-center"
          role="dialog"
          aria-modal="true"
        >
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-gray-500/75"
            onClick={() => setOpenConfirm(false)}
            aria-hidden="true"
          />
          {/* Modal */}
          <div className="relative bg-white rounded-xl overflow-hidden shadow-xl w-full max-w-lg mx-4">
            <div className="px-5 py-6">
              <div className="sm:flex sm:items-start">
                <div className="mx-auto sm:mx-0 flex-shrink-0 flex items-center justify-center h-12 w-12 rounded-full bg-red-100">
                  <svg
                    className="h-6 w-6 text-red-600"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M12 9v2m0 4h.01M4.93 19h14.14c1.54 0 2.5-1.67 1.73-3L13.73 4c-.77-1.33-2.69-1.33-3.46 0L3.2 16c-.77 1.33-.2 3 1.73 3z"
                    />
                  </svg>
                </div>
                <div className="mt-4 sm:mt-0 sm:ml-4 sm:text-left text-center">
                  <h3 className="text-lg leading-6 font-bold text-gray-900">
                    확인 메시지
                  </h3>
                  <p className="mt-2 text-sm text-gray-600">
                    이 작업은 되돌릴 수 없습니다. 정말로 내보내시겠습니까?
                  </p>
                </div>
              </div>
            </div>
            <div className="bg-gray-50 px-5 py-3 sm:px-6 sm:flex sm:flex-row-reverse gap-2">
              <button
                type="button"
                onClick={handleConfirm}
                className="w-full sm:w-auto inline-flex justify-center rounded-md px-4 py-2 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
              >
                확인
              </button>
              <button
                type="button"
                onClick={() => setOpenConfirm(false)}
                className="w-full sm:w-auto inline-flex justify-center rounded-md px-4 py-2 text-sm font-semibold border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
              >
                취소
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
