// hooks/useCooldownClick.js
import { useRef, useState } from "react";

export default function useCooldownClick(wait = 2000) {
  const last = useRef(0);
  const [cooling, setCooling] = useState(false);

  const withCooldown = (fn) => (e) => {
    const now = Date.now();
    if (now - last.current < wait) return; // 쿨타임 중이면 무시
    last.current = now;
    setCooling(true);
    try {
      fn?.(e);
    } finally {
      setTimeout(() => setCooling(false), wait);
    }
  };

  return { withCooldown, cooling };
}
