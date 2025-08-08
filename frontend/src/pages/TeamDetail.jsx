import React from "react";
import { Swiper, SwiperSlide } from "swiper/react";
import { Mousewheel, FreeMode } from "swiper/modules";
import "swiper/css";
import "swiper/css/mousewheel";
import "swiper/css/free-mode";
import "./CardSwiper.css";

export default function HorizontalCardFreeMode() {
  const cards = Array.from({ length: 10 }, (_, i) => ({
    id: i + 1,
    title: `Card ${i + 1}`,
  }));

  return (
    <div className="w-full h-screen flex items-center justify-center bg-gray-100">
      <Swiper
        modules={[Mousewheel, FreeMode]}
        direction="horizontal"
        slidesPerView={"auto"}
        centeredSlides={true}
        spaceBetween={8}
        freeMode={true}
        freeModeMomentum={true}
        freeModeMomentumRatio={0.5}
        mousewheel={true}
        speed={400}
        loop={false}
        watchSlidesProgress={true}
        // onProgress={(swiper) => { ... }}  // 주석 처리
        className="max-w-6xl"
      >
        {cards.map((card) => (
          <SwiperSlide key={card.id} className="card-slide2">
            <div className="card-content2">{card.title}</div>
          </SwiperSlide>
        ))}
      </Swiper>
    </div>
  );
}

// import React from "react";
// import { Swiper, SwiperSlide } from "swiper/react";
// import { Mousewheel } from "swiper/modules";
// import "swiper/css";
// import "swiper/css/mousewheel";
// import "./CardSwiper.css";

// export default function HorizontalCardSwiper() {
//   const cards = Array.from({ length: 10 }, (_, i) => ({
//     id: i + 1,
//     title: `Card ${i + 1}`,
//   }));

//   return (
//     <div className="w-full h-screen flex items-center justify-center bg-gray-100">
//       <Swiper
//         modules={[Mousewheel]}
//         direction="horizontal"
//         slidesPerView={"auto"} // 카드 폭 고정
//         centeredSlides={true}
//         mousewheel={true}
//         speed={400}
//         loop={true}
//         spaceBetween={40}
//         watchSlidesProgress={true} // 진행도 감지
//         onProgress={(swiper) => {
//           swiper.slides.forEach((slide) => {
//             const progress = Math.abs(slide.progress); // 중앙과의 거리
//             // scale: 중앙 1.1 → 양옆 0.85 → 멀수록 0.7까지 감소
//             const scale =
//               progress === 0 ? 1.1 : Math.max(0.7, 1.1 - progress * 0.25);

//             // opacity: 중앙 1 → 멀수록 0.4까지 감소
//             const opacity = Math.max(0.4, 1 - progress * 0.3);

//             slide.style.transform = `scale(${scale})`;
//             slide.style.opacity = opacity;
//             slide.style.transition = "transform 0.3s ease, opacity 0.3s ease";
//           });
//         }}
//         className="max-w-5xl"
//       >
//         {cards.map((card) => (
//           <SwiperSlide key={card.id} className="card-slide">
//             <div className="card-content">{card.title}</div>
//           </SwiperSlide>
//         ))}
//       </Swiper>
//     </div>
//   );
// }
