// components/CooldownButton.jsx
import React from "react";
import useCooldownClick from "@/hooks/useCooldownClick";
import { Button } from "@/components/Button";
import { cn } from "@/lib/utils";

export default function CooldownButton({
  cooldown = 1500,
  onClick,
  className,
  coolingClassName = "cursor-wait opacity-70",
  children,
  asChild,
  disabled, // 외부 강제 disabled는 그대로 반영
  loadingText = "회의 생성",
  ...props
}) {
  const { withCooldown, cooling } = useCooldownClick(cooldown);

  const handleClick = (e) => {
    if (cooling) {
      // 쿨다운 중에는 시각적 클릭은 허용하되, 동작·네비게이션은 막기
      if (asChild) e.preventDefault(); // <a> 등일 때 이동 방지
      e.stopPropagation();
      return;
    }
    return withCooldown(onClick)?.(e);
  };

  return (
    <Button
      {...props}
      asChild={asChild}
      onClick={handleClick}
      disabled={Boolean(disabled)} // 쿨다운 때문에는 disabled 주지 않음
      aria-busy={cooling} // 상태 표시는 busy로
      // ❌ aria-disabled 주지 마세요 (Button 기본 스타일이 pointer-events:none을 걸어요)
      className={cn(className, cooling && coolingClassName)}
      data-cooling={cooling || undefined} // 필요시 스타일 훅
    >
      {children}
    </Button>
  );
}
