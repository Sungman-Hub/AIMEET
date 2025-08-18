// src/pages/home/Home.jsx
import LandingImage from "@/assets/icon/landingimg2.png";
import RightBg from "@/assets/icon/grid.png";
import { Button } from "../../components/Button";
import { useNavigate } from "react-router-dom";
import { motion, useScroll, useTransform, useSpring } from "framer-motion";
import { useRef } from "react";
import informationImg from "@/assets/image/meetings.png";
import historyVideo from "@/assets/video/history.mp4";
import summaryVideo from "@/assets/video/summary.mp4";
import meetingVideo from "@/assets/video/meeting.mp4";
import downArrow from "@/assets/icon/downArrow.png";
import rightArrow from "@/assets/icon/rightArrow.png";

export default function Home() {
  const navigate = useNavigate();
  const goService = () => navigate("/teams");

  // ── HERO (왼쪽 이미지 확장 + 오른쪽 텍스트/배경) ──────────────────
  const heroRef = useRef(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"], // 섹션 시작~끝 기준
  });

  // ★ 스프링으로 스크롤 진행도를 부드럽게
  const smoothHero = useSpring(scrollYProgress, {
    stiffness: 80,
    damping: 20,
    mass: 0.3,
  });

  // 이미지: 왼쪽 52vw → 98vw 확장, 포지션 left → center
  const wrapW = useTransform(smoothHero, [0, 1], ["52vw", "98vw"]);
  const objPos = useTransform(smoothHero, [0, 1], ["left center", "center center"]);

  // 텍스트 & 오른쪽 배경: 페이드아웃
  const textOpacity = useTransform(smoothHero, [0, 0.4, 0.5], [1, 0.1, 0]);
  const bgOpacity   = useTransform(smoothHero, [0, 0.4, 0.5], [1, 0.1, 0]);

  // ★ 히어로 텍스트가 사라질 때 클릭 막지 않도록 pointer-events도 함께 전환
  const textPointer = useTransform(smoothHero, [0, 0.35, 0.45, 1], ["auto", "auto", "none", "none"]);

  const FILL_MODE = "cover";

  // ── FEATURE (세로 스크롤 → 가로 이동) ───────────────────────────
  const featureRef = useRef(null);
  const { scrollYProgress: featureProgress } = useScroll({
    target: featureRef,
    offset: ["start start", "end start"], // 이 섹션 시작~끝 0→1
  });

  const mobileFeatureRef = useRef(null);

  const scrollToFeatures = () => {
    const isMobile = typeof window !== "undefined" && window.innerWidth < 768;
    const target = isMobile ? mobileFeatureRef.current : featureRef.current;
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  // 패널 하나만큼 오른쪽으로 이동시키는 함수 (이동량은 필요시 조절: 3.1 → 3.5 등)
  const scrollRightOnePanel = () => {
    if (!featureRef.current) return;
    const section = featureRef.current;
    const sectionHeight = section.getBoundingClientRect().height; // 350vh에 해당하는 px
    const step = sectionHeight / 3.1; // 3패널 → 2스텝 기준(감각에 맞게 조절 OK)
    window.scrollBy({ top: step, behavior: "smooth" });
  };

  // ★ 가로 섹션도 스프링으로 부드럽게
  const smoothFeature = useSpring(featureProgress, {
    stiffness: 60,
    damping: 22,
    mass: 0.32,
  });

  // 3장(=300vw) 트랙을 0 → -200vw로 이동 (1→2→3 순서)
  const trackX = useTransform(smoothFeature, [0, 0.635], ["0vw", "-200vw"]);

  // 섹션 체류 시간 (크게 줄수록 천천히 이동)
  const SECTION_HEIGHT = "350vh";

  return (
    <div className="w-full">
      {/* ── HERO ───────────────────────────────────────────────────── */}
      <section ref={heroRef} className="relative h-[180vh]">
        {/* 오른쪽 상단 '바로 입장하기 →' 텍스트 링크 */}
        <motion.div
          className="fixed top-6 right-6 z-30"
          style={{ opacity: textOpacity, pointerEvents: textPointer }}
        >
          <button
            onClick={goService}
            className="text-black text-base md:text-lg font-semibold hover:underline focus:outline-none"
          >
            바로 입장하기 →
          </button>
        </motion.div>

        {/* sticky 이미지 (왼쪽에서 시작해 확장) */}
        <motion.div
          style={{ width: wrapW, willChange: "width" }}
          className="sticky top-0 h-screen overflow-hidden z-20"
        >
          <motion.img
            src={LandingImage}
            alt="회의실 이미지"
            style={{ objectPosition: objPos, willChange: "object-position" }}
            className={`w-full h-full ${
              FILL_MODE === "cover" ? "object-cover" : "object-contain bg-white"
            } select-none pointer-events-none`}
          />
        </motion.div>

        {/* 오른쪽 패널 배경 (초반 노출 후 페이드아웃) */}
        <motion.div
          className="fixed inset-y-0 right-0 w-full md:w-[50vw] z-5 pointer-events-none"
          style={{
            opacity: bgOpacity,
            backgroundImage: `url(${RightBg})`,
            backgroundSize: "cover",
            backgroundPosition: "center",
            backgroundRepeat: "no-repeat",
            backgroundColor: "rgba(255, 255, 255, 0.5)", // 배경 위에 반투명 흰색
            backgroundBlendMode: "overlay",               // 배경과 색을 섞는 모드
            willChange: "opacity",
          }}
        />

        {/* 텍스트 (고정 + 페이드아웃) */}
        <motion.div
          className="fixed right-[0.5vw] top-[32vh] z-10 w-[520px] max-w-[60vw]"
          style={{ opacity: textOpacity, pointerEvents: textPointer, willChange: "opacity" }}
        >
          <div className="w-full max-w-[520px] text-center md:text-left">
            <h1 className="font-black text-3xl md:text-5xl py-2 leading-tight">자유롭게 회의하고</h1>
            <h1 className="font-black text-3xl md:text-5xl py-2 leading-tight">편하게 요약받자!</h1>
            <p className="font-bold text-xl mt-3">화상회의 AI 자동요약 서비스</p>
            {/* <p className="font-normal text-[#A593E0] text-xl">AIMeet</p> */}
            <motion.img
              src={downArrow}
              alt="아래로 이동"
              onClick={scrollToFeatures}
              className="mt-8 ml-32 w-[60px] h-[60px] cursor-pointer select-none inline-block"
              initial={{ y: 0 }}
              animate={{ y: [0, 6, 0] }}
              transition={{ duration: 1.2, repeat: Infinity, ease: "easeInOut" }}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && scrollToFeatures()}
            />
          </div>
        </motion.div>
      </section>

      {/* ── FEATURE: 가로 이동 섹션 (데스크톱) ─────────────────────── */}
      <section
        ref={featureRef}
        className="relative bg-white hidden md:block"
        style={{ height: SECTION_HEIGHT }}
      >
        <div className="sticky top-0 h-screen overflow-hidden">
          <motion.div
            style={{ x: trackX, willChange: "transform" }}
            className="flex h-full w-[300vw] items-center"
          >
            {/* 1. 실시간 회의 */}
            <div className="relative w-[100vw] h-full flex items-center justify-center">
              <FeaturePanel
                title="실시간 회의"
                desc="간편한 초대와 안정적인 화상회의 환경을 통해 소통해보세요."
                videoSrc={meetingVideo}
              />
              {/* 패널 오른쪽 끝 화살표 */}
              <motion.button
                onClick={scrollRightOnePanel}
                className="absolute right-8 top-1/2 -translate-y-1/2 z-30 p-6 -m-6 cursor-pointer bg-transparent border-none"
                initial={{ x: 0 }}
                animate={{ x: [0, 5, 0] }}
                transition={{ duration: 1.2, repeat: Infinity, ease: "easeInOut" }}
                whileTap={{ scale: 0.95 }}
                aria-label="다음 패널로 이동"
                style={{ touchAction: "manipulation" }}
              >
                <img
                  src={rightArrow}
                  alt=""
                  className="w-[60px] h-[60px] object-contain pointer-events-none select-none"
                  draggable={false}
                />
              </motion.button>
            </div>

            {/* 2. AI 자동요약 */}
            <div className="relative w-[100vw] h-full flex items-center justify-center">
              <FeaturePanel
                title="AI 자동요약"
                desc="회의 종료 시 자동으로 내용 요약 · 핵심 키워드 제공"
                videoSrc={summaryVideo}
              />
              {/* 패널 오른쪽 끝 화살표 */}
              <motion.button
                onClick={scrollRightOnePanel}
                className="absolute right-8 top-1/2 -translate-y-1/2 z-30 p-6 -m-6 cursor-pointer bg-transparent border-none"
                initial={{ x: 0 }}
                animate={{ x: [0, 5, 0] }}
                transition={{ duration: 1.2, repeat: Infinity, ease: "easeInOut" }}
                whileTap={{ scale: 0.95 }}
                aria-label="다음 패널로 이동"
                style={{ touchAction: "manipulation" }}
              >
                <img
                  src={rightArrow}
                  alt=""
                  className="w-[60px] h-[60px] object-contain pointer-events-none select-none"
                  draggable={false}
                />
              </motion.button>
            </div>

            {/* 3. 히스토리 관리 */}
            <div className="w-[100vw] h-full flex items-center justify-center">
              <FeaturePanel
                title="히스토리 관리"
                desc="팀별 회의 기록 · 참여자 관리 · 공유파일 관리까지 한 번에"
                videoSrc={historyVideo}
              />
            </div>
          </motion.div>
        </div>
      </section>

      {/* ── FEATURE: 모바일 폴백(세로 카드) ───────────────────────── */}
      <section ref={mobileFeatureRef} className="py-16 bg-white md:hidden">
        <div className="mx-auto max-w-6xl px-6 grid grid-cols-1 gap-6">
          <Feature title="실시간 회의" desc="간편한 초대와 안정적인 화상회의 환경" />
          <Feature title="AI 자동요약" desc="회의 종료 즉시 요약·핵심 키워드 제공" />
          <Feature title="히스토리 관리" desc="팀별 회의 기록/파일/알림까지 한 번에" />
        </div>
      </section>

      {/* ── 서비스 소개 섹션 2: 사용 흐름 (풀스크린) ───────────────────── */}
      <section className="bg-gray-50">
        <div className="min-h-screen mx-auto max-w-6xl px-6 grid md:grid-cols-2 gap-12 items-center">
          {/* 텍스트 & 단계 안내 */}
          <div>
            <h2 className="text-3xl md:text-5xl font-extrabold mb-6 leading-tight">
              이렇게 사용해요
            </h2>
            <p className="text-gray-600 mb-10">
              소셜 로그인으로 바로 시작하고, 팀을 만들거나 초대 링크로 합류한 뒤,
              원하는 시간에 회의를 생성하면 끝! 회의 시간에 맞춰 입장해 화상 회의를 진행하고,
              자동 요약으로 내용을 바로 공유하세요.
            </p>

            {/* 4단계 플로우 */}
            <ol className="space-y-5">
              {/* 1 */}
              <li className="flex items-start gap-4">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#A593E0] text-white font-bold">
                  1
                </span>
                <div>
                  <h3 className="text-lg font-semibold">로그인</h3>
                  <p className="text-gray-600 text-sm">
                    소셜 로그인을 통해 클릭 한 번으로 간편하게 로그인
                  </p>
                </div>
              </li>
              {/* 2 */}
              <li className="flex items-start gap-4">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#A593E0] text-white font-bold">
                  2
                </span>
                <div>
                  <h3 className="text-lg font-semibold">팀 생성 및 가입</h3>
                  <p className="text-gray-600 text-sm">
                    팀을 생성하거나 초대 링크를 통해 간편하게 가입
                  </p>
                </div>
              </li>
              {/* 3 */}
              <li className="flex items-start gap-4">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#A593E0] text-white font-bold">
                  3
                </span>
                <div>
                  <h3 className="text-lg font-semibold">회의 생성</h3>
                  <p className="text-gray-600 text-sm">
                    원하는 시간에 회의 생성 · 이메일 알림 자동 발송
                  </p>
                </div>
              </li>
              {/* 4 */}
              <li className="flex items-start gap-4">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#A593E0] text-white font-bold">
                  4
                </span>
                <div>
                  <h3 className="text-lg font-semibold">화상 회의</h3>
                  <p className="text-gray-600 text-sm">
                    회의 시작 시간 이후 입장 가능 · 호스트가 방 생성 시 바로 입장
                  </p>
                </div>
              </li>
            </ol>

            {/* 버튼: 입장하기 */}
            <Button
              variant="lavender"
              onClick={goService}
              className="mt-10 w-[210px] h-[50px] text-md"
            >
              입장하기
            </Button>
          </div>

          {/* 우측 비주얼(이미지/모형) */}
          <div className="h-[583px] w-auto rounded-2xl bg-white shadow overflow-hidden">
            <img
              src={informationImg}
              alt="AIMeet 실시간 회의 미리보기"
              className="w-full h-full object-cover"
              loading="lazy"
            />
          </div>
        </div>
      </section>
    </div>
  );
}

/* ── 가로 섹션용 큰 패널 ───────────────────────────────────────── */
function FeaturePanel({ title, desc, videoSrc }) {
  return (
    <div className="max-w-3xl mx-auto px-10">
      <div className="rounded-2xl border border-gray-200 shadow-lg p-6 md:p-10 bg-white/80 backdrop-blur">
        {/* 이미지 영역 (옵션) */}
        {videoSrc && (
          <div className="mb-6">
            <video
              src={videoSrc}
              autoPlay
              loop
              muted
              playsInline
              style={{ width: '100%', borderRadius: '12px' }}
            />
          </div>
        )}

        <h2 className="text-3xl md:text-4xl font-extrabold mb-4">{title}</h2>
        <p className="text-base md:text-lg text-gray-600 leading-relaxed">{desc}</p>
      </div>
    </div>
  );
}

/* ── 모바일 폴백 카드 ──────────────────────────────────────────── */
function Feature({ title, desc }) {
  return (
    <div className="p-6 rounded-2xl bg-gray-50 border border-gray-200">
      <h3 className="text-lg font-bold mb-2">{title}</h3>
      <p className="text-gray-600">{desc}</p>
    </div>
  );
}
