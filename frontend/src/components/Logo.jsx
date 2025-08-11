export default function Logo({
  size = 48,             // 심볼 크기(px)
  purple = "#7a64dd",   // 보라 색상(AIM/링)
  red = "#ff0000",      // 빨강(깜빡임 + MEET)
  overlapX = -32,        // MEET의 X 겹침(px, 음수일수록 더 겹침)
  overlapY = 2,         // MEET의 아래 이동(px)
  tilt = 0,             // MEET 기울임(deg)
  ringStroke = 16,       // 보라 링 굵기
  outerStroke = 4,       // 바깥 원 굵기
  pulseSec = 2,          // 깜빡임 주기(초)
  wordSize = 'clamp(20px,8vw,28px)', // 텍스트 크기
  gap = 10,              // 심볼-텍스트 간격(px)
  showGuides = true,     // 빨간 가이드 라인 보이기 여부
  onClick,               // 클릭 핸들러
  className = '',        // 외부에서 추가 클래스
  ariaLabel = 'AIMeet 로고', // 접근성 라벨
}) {
  return (
    <div
      className={`aimlogo-wrap ${className}`}
      aria-label={ariaLabel}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
    >
      {/* 심볼 */}
      <svg
        className="aimlogo-mark"
        viewBox="0 0 120 120"
        role="img"
        aria-label="AIMeet 심볼"
        width={size}
        height={size}
      >
        {/* 바깥 원 */}
        <circle cx="60" cy="60" r="52" fill="none" stroke="#c8686b" strokeWidth={outerStroke} />

        {/* 가이드 라인 (옵션) */}
        {showGuides && (
          <>
            <line x1="60" y1="8" x2="60" y2="112" stroke="#c8686b" strokeWidth={outerStroke} strokeLinecap="round" opacity="0.9" />
            <line x1="8" y1="60" x2="112" y2="60" stroke="#c8686b" strokeWidth={outerStroke} strokeLinecap="round" opacity="0.9" />
          </>
        )}

        {/* 45도 회전된 보라 링 */}
        <g transform="translate(60,60) rotate(45)">
          <circle r="36" fill="none" stroke={purple} strokeWidth={ringStroke} strokeLinecap="round" />
          {/* 분할 간격 */}
          <rect x="-3" y="-48" width="6" height="24" fill="white" rx="3" />
          <rect x="-3" y="24" width="6" height="24" fill="white" rx="3" />
          <rect x="24" y="-3" width="24" height="6" fill="white" rx="3" />
          <rect x="-48" y="-3" width="24" height="6" fill="white" rx="3" />
        </g>

        {/* 흰색 배경 원 (뒤쪽) */}
        <circle cx="60" cy="60" r="12" fill="white" />
        {/* 깜빡이는 빨강 원 (위쪽) */}
        <circle className="aimlogo-pulse" cx="60" cy="60" r="12" fill={red} />
      </svg>

      {/* 텍스트 */}
      <div className="aimlogo-word" aria-hidden="true" style={{ fontSize: wordSize, gap: `${gap}px` }}>
        <span
            className="aimlogo-aim"
            style={{
                color: purple,
                zIndex: 5,
                transform: "translateY(-1.5px)" // 위로 4px 올리기
            }}
        >
            AIM
        </span>
        <span
            className="aimlogo-meet"
            style={{
                color: "#ffffffff",
                marginLeft: `${overlapX}px`,
                transform: `translateY(${overlapY}px) rotate(${tilt}deg)`,
                position: "relative",
                zIndex: 1
            }}
        >
            MEET
        </span>
      </div>

      {/* 컴포넌트 전용 스타일 */}
      <style>{`
        .aimlogo-wrap{display:flex;align-items:center;gap:${gap}px;filter:drop-shadow(0 4px 8px rgba(0,0,0,.2));cursor:${onClick ? 'pointer' : 'default'};}
        .aimlogo-mark{flex:0 0 auto;height:auto}
        .aimlogo-word{display:flex;align-items:flex-end;line-height:1;font-weight:1000;letter-spacing:.02em;text-shadow:2px 2px 6px rgba(0,0,0,.2)}
        .aimlogo-pulse{animation:aimlogo-pulse ${pulseSec}s ease-in-out infinite}
        @keyframes aimlogo-pulse{0%,100%{opacity:1}50%{opacity:0}}
        @media (max-width:520px){.aimlogo-wrap{gap:12px}.aimlogo-word{font-size:clamp(28px,10vw,60px)}}
      `}</style>
    </div>
  );
}
