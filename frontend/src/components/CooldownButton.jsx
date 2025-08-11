import useCooldownClick from "@/hooks/useCooldownClick";
import { Button } from "@/components/Button";

const CooldownButton = function () {
  const { withCooldown, cooling } = useCooldownClick(1500);

  return (
    <Button
      onClick={withCooldown(() => {
        console.log("실행!");
      })}
      // 시각 피드백만 추가 (클릭은 받아도 onClick은 무시됨)
      className={cooling ? "cursor-wait opacity-70" : ""}
      aria-busy={cooling}
    >
      {cooling ? "잠시만요..." : "생성"}
    </Button>
  );
};

export default CooldownButton;
