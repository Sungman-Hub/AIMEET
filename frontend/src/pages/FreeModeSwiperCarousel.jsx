import { useRef, useMemo } from "react";
import { Swiper, SwiperSlide } from "swiper/react";
import { FreeMode } from "swiper/modules";
import "swiper/css";
import "swiper/css/free-mode";

import TeamBoxCard from "@/components/TeamBoxCard";

export default function FreeModeSwiperCarousel({
  items,
  selectedTeamId,
  onSelect,
}) {
  const CARD_W = 198;
  const CARD_H = 250;
  const GAP = 8; // px

  // 6칸(양끝 반개 포함) 가시영역 폭
  const VIEWPORT_W = `calc(6*${CARD_W}px + 5*${GAP}px)`;

  const swiperRef = useRef(null);
  const data = useMemo(() => items ?? [], [items]);

  const snapToBase = (baseIndex, speed = 420) => {
    const sw = swiperRef.current;
    if (!sw) return;
    sw.slideToLoop(baseIndex, speed);
    requestAnimationFrame(() => updateScales(sw));
  };

  // 화면 중앙 기준 스케일 계산(중앙 근처에서만 크게)
  function updateScales(sw) {
    const minScale = 0.9;
    const viewportCenterX = sw.el.getBoundingClientRect().left + sw.width / 2;
    const focusRangePx =
      (sw.slides[0]?.getBoundingClientRect().width || CARD_W) * 1.1;

    sw.slides.forEach((el) => {
      const r = el.getBoundingClientRect();
      const slideCenterX = r.left + r.width / 2;
      const dist = Math.abs(slideCenterX - viewportCenterX);
      let t = Math.min(1, dist / focusRangePx);
      t = t * t;
      const scale = minScale + (1 - minScale) * (1 - t);
      const inner = el.querySelector(".card-scale");
      if (inner) inner.style.transform = `scale(${scale})`;
    });
  }

  // 시작 시 선택된(없으면 가운데) 카드가 중앙에 오게
  const onSwiperInit = (sw) => {
    swiperRef.current = sw;
    const startIdx =
      data.findIndex((t) => String(t.teamId) === String(selectedTeamId)) >= 0
        ? data.findIndex((t) => String(t.teamId) === String(selectedTeamId))
        : Math.floor(data.length / 2);
    sw.slideToLoop(startIdx, 0);
    requestAnimationFrame(() => updateScales(sw));
  };

  return (
    <div
      className="relative rounded-2xl "
      // ⭕️ 더 이상 padding으로 반쪽 노출하지 않음
      style={{ width: VIEWPORT_W, height: CARD_H + 32 }} // 위아래 여유 32px
    >
      <Swiper
        modules={[FreeMode]}
        loop
        freeMode={{
          enabled: true,
          momentum: true,
          momentumRatio: 1.1,
          momentumVelocityRatio: 1.1,
        }}
        slidesPerView="auto"
        spaceBetween={GAP}
        centeredSlides
        centeredSlidesBounds
        // ⭕️ 반쪽 노출은 Swiper의 오프셋으로 처리 (카드 절반)
        slidesOffsetBefore={CARD_W / 2}
        slidesOffsetAfter={CARD_W / 2}
        onSwiper={onSwiperInit}
        watchSlidesProgress
        onSetTranslate={(sw) => updateScales(sw)}
        onResize={(sw) => updateScales(sw)}
        onSlideChangeTransitionEnd={(sw) => updateScales(sw)}
        style={{ height: CARD_H + 32 }} // Swiper 높이 고정
      >
        {data.map((team, baseIdx) => (
          <SwiperSlide
            key={team.teamId}
            // 슬라이드 자체를 카드 크기로 고정
            style={{ width: CARD_W, height: CARD_H }}
            // ⭕️ 세로 가운데 정렬
            className="!flex !items-center !justify-center !mr-2"
          >
            {/* 스케일 대상 래퍼 */}
            <div className="flex items-center">
              <div className="card-scale transition-transform duration-200 ease-out">
                <TeamBoxCard
                  team={team}
                  isSelected={String(selectedTeamId) === String(team.teamId)}
                  onCardClick={(clicked) => {
                    // 1) 중앙으로 스냅
                    snapToBase(baseIdx);
                    // 2) 선택 상태 반영 (여기서 navigate 원하면 setTimeout으로 300ms 정도 뒤에)
                    onSelect?.(clicked);
                  }}
                />
              </div>
            </div>
          </SwiperSlide>
        ))}
      </Swiper>
    </div>
  );
}
