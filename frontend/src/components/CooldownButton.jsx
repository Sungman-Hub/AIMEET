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
  asChild, // 받아서 아래로 넘김
  disabled, // 외부에서 강제 disabled도 허용
  loadingText = "회의 생성",
  ...props // variant, size 등
}) {
  const { withCooldown, cooling } = useCooldownClick(cooldown);

  const isDisabled = Boolean(disabled) || cooling;

  const handleClick = (e) => {
    if (isDisabled) return; // asChild일 때도 클릭 무력화
    return withCooldown(onClick)?.(e);
  };

  return (
    <Button
      {...props}
      asChild={asChild}
      onClick={handleClick}
      disabled={!asChild ? isDisabled : undefined} // 실제 <button>일 때만 disabled 속성
      aria-disabled={isDisabled} // asChild 대응 + 스타일 훅
      aria-busy={cooling}
      className={cn(className, isDisabled && coolingClassName)}
    >
      {isDisabled ? loadingText : children}
    </Button>
  );
}
