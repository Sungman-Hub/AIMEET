// App.jsx
import FreeLoopCarousel from "./FreeLoopCarousel";
import "./carousel.css";

export default function App() {
  // 실제로는 카드 데이터를 프로젝트에서 받아오면 됩니다.
  const items = Array.from({ length: 10 }, (_, i) => ({
    id: i + 1,
    title: `카드 ${i + 1}`,
    color: `hsl(${(i * 36) % 360} 70% 55%)`,
  }));

  return (
    <div className="page">
      <h1 className="h1">Free-Mode Infinite Carousel (No Swiper)</h1>
      <FreeLoopCarousel items={items} />
    </div>
  );
}
