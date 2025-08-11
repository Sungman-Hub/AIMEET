// FreeLoopCarousel.jsx
import { useEffect, useMemo, useRef, useState } from "react";

export default function FreeLoopCarousel({ items }) {
  /**
   * ✅ 요구사항에 맞춘 기본 파라미터
   * - 6칸 가시영역: "왼쪽 반칸 + 가운데 5개 + 오른쪽 반칸"
   *   => 가로폭을 "6칸 * CARD_WIDTH + 5칸 * GAP"로 고정 예시
   *   (프로덕션에서는 반응형으로 바꿔도 됩니다)
   * - 중앙 카드가 양옆보다 조금 더 크게 (scale 1.0 ~ 0.9)
   */
  const CARD_WIDTH = 220; // 카드 실제 너비(px)
  const GAP = 16; // 카드 사이 간격(px)
  const VISIBLE_FULL = 5; // 가운데 꽉 보이는 카드 개수
  const VIEWPORT_WIDTH = 6 * CARD_WIDTH + 5 * GAP; // 양끝 반칸 포함 총 가시폭
  const ITEM_SIZE = CARD_WIDTH + GAP; // 카드 1칸 차지 폭
  const LOOP_COUNT = items.length; // 원본 아이템 개수
  const TRACK_REPEAT = 3; // 무한루프 자연스럽게 하려고 3배 렌더

  // 시작 오프셋: 가운데 복제본의 시작점으로 맞추기
  const INITIAL_OFFSET = -LOOP_COUNT * ITEM_SIZE;

  // 상태/참조들
  const containerRef = useRef(null);
  const rafRef = useRef(0);
  const isDraggingRef = useRef(false);
  const lastPosRef = useRef(0); // 마지막 포인터 X
  const lastTimeRef = useRef(0); // 마지막 이벤트 시간
  const velocityRef = useRef(0); // 관성용 속도(px/ms)
  const [offset, setOffset] = useState(INITIAL_OFFSET); // 트랙 translateX 값

  // 드래그 중일 때는 transition 없이 즉시 반응하기 위함(옵션)
  const [isPointerDown, setIsPointerDown] = useState(false);

  // 3배로 늘린 리스트 ( …원본, 원본, 원본… )
  const tripled = useMemo(() => {
    const arr = [];
    for (let r = 0; r < TRACK_REPEAT; r++) {
      for (let i = 0; i < LOOP_COUNT; i++) {
        arr.push({ ...items[i], _key: `${r}-${i}` });
      }
    }
    return arr;
  }, [items]);

  // 무한루프 유지: offset이 너무 왼/오른쪽으로 가면 가운데 복제영역으로 점프
  const normalizeOffset = (raw) => {
    const TOTAL = LOOP_COUNT * ITEM_SIZE; // 원본 한 세트 폭
    // 가운데 복제 세트 주변으로 오프셋을 유지
    // raw가 INITIAL_OFFSET에서 너무 벗어나면 +/- TOTAL 단위로 보정
    let x = raw;
    while (x > INITIAL_OFFSET + TOTAL) x -= TOTAL;
    while (x < INITIAL_OFFSET - TOTAL) x += TOTAL;
    return x;
  };

  // 관성(모멘텀) 시뮬레이션용 애니메이션 루프
  const animate = () => {
    // 매 프레임 속도 감소(마찰)
    const friction = 0.92; // 0~1, 낮을수록 빨리 멈춤
    const minAbsVelocity = 0.02; // 이 값보다 작아지면 정지
    const v = velocityRef.current * friction;

    if (Math.abs(v) < minAbsVelocity) {
      velocityRef.current = 0;
      rafRef.current = 0;
      return; // 멈춤
    }

    velocityRef.current = v;
    setOffset((prev) => normalizeOffset(prev + v * 16)); // 60fps 가정 → 약 16ms/frame
    rafRef.current = requestAnimationFrame(animate);
  };

  // 포인터(마우스/터치) 다운
  const onPointerDown = (e) => {
    // 터치/마우스 통일: pointer events 사용 권장
    isDraggingRef.current = true;
    setIsPointerDown(true);

    const clientX = e.clientX ?? e.touches?.[0]?.clientX;
    lastPosRef.current = clientX;
    lastTimeRef.current = performance.now();

    // 드래그 시작 시 관성 애니 중이면 중단
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = 0;
    velocityRef.current = 0;

    // 포인터 캡쳐(드래그 중 커서가 밖으로 나가도 이벤트 받도록)
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  // 포인터 이동
  const onPointerMove = (e) => {
    if (!isDraggingRef.current) return;
    const clientX = e.clientX ?? e.touches?.[0]?.clientX;
    const now = performance.now();

    const dx = clientX - lastPosRef.current;
    const dt = Math.max(1, now - lastTimeRef.current); // ms (0 방지)

    // 오프셋 갱신 (좌로 드래그하면 카드가 오른쪽→왼쪽으로 흐르도록 -dx)
    setOffset((prev) => normalizeOffset(prev + dx));

    // 속도(픽셀/밀리초) 갱신 → 손 떼면 관성에 사용
    velocityRef.current = dx / dt;

    // 다음 계산을 위해 저장
    lastPosRef.current = clientX;
    lastTimeRef.current = now;
  };

  // 포인터 업/캔슬
  const onPointerUp = (e) => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    setIsPointerDown(false);

    // 손 떼면 관성 시작
    if (!rafRef.current) {
      rafRef.current = requestAnimationFrame(animate);
    }
  };

  // 리사이즈 대응(선택사항): 여기서는 고정 VIEWPORT_WIDTH 예제라 생략 가능
  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  // 중앙 강조 스케일 계산:
  // 카드 중심이 컨테이너 중심에서 멀어질수록 0.9까지 서서히 축소
  const scaleFor = (cardCenterX, containerCenterX) => {
    const dist = Math.abs(cardCenterX - containerCenterX);
    const maxDist = (VIEWPORT_WIDTH / 2) * 1.0; // 스케일 감쇠 범위
    const t = Math.min(1, dist / maxDist); // 0(중앙)~1(멀리)
    const minScale = 0.9; // 가장 작은 스케일
    return minScale + (1 - minScale) * (1 - t); // 중앙 1.0 → 바깥 0.9
  };

  // 렌더
  return (
    <div
      className="carousel"
      style={{ width: VIEWPORT_WIDTH }}
      ref={containerRef}
    >
      <div
        className={`track ${isPointerDown ? "no-transition" : ""}`}
        style={{
          // 트랙 자체는 translateX로만 움직임 (GPU friendly)
          transform: `translateX(${offset}px)`,
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        {tripled.map((item, i) => {
          // 각 카드의 '왼쪽 X' 위치 = i * ITEM_SIZE
          const leftX = i * ITEM_SIZE;
          // 카드의 '중심 X' = leftX + CARD_WIDTH/2 + 현재 트랙 offset
          // 하지만 track이 움직이므로 track의 translateX는 위에 이미 적용됨.
          // 시각적으로는 컨테이너 중앙을 기준으로 거리 계산:
          const containerCenterX = VIEWPORT_WIDTH / 2;
          const cardCenterX = leftX + CARD_WIDTH / 2 + offset * -1; // offset이 왼쪽으로 가면 화면상 카드는 오른쪽으로 보임 → 거리 계산에선 반대로

          const s = scaleFor(cardCenterX, containerCenterX);

          return (
            <div
              key={item._key}
              className="card"
              style={{
                width: CARD_WIDTH,
                marginRight: GAP,
                background: item.color,
                transform: `scale(${s})`,
              }}
            >
              <div className="cardInner">
                <div className="title">{item.title}</div>
                <div className="desc">중앙에 가까울수록 살짝 커집니다.</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* 접근성/보조 UI: 좌우 안내(옵션) */}
      <div className="hint">마우스로 드래그해보세요</div>
    </div>
  );
}
