// import TeamListCard from "../components/TeamListCard";
// import TeamBoxCard from "../components/TeamBoxCard";
// import TeamMeetingList from "../components/TeamMeetingList";
// import axios from "@/apis/axiosInstance";
// import { Button } from "../components/Button";
// import { useEffect, useState } from "react";
// import EditUserModal from "../components/EditUserModal";
// import profileBg from "@/assets/icon/profile_background.png";
// import emailIcon from "@/assets/icon/email_icon.png";
// import admissionIcon from "@/assets/icon/admission_icon.png";
// import maleIcon from "@/assets/icon/male_icon.png";
// import femaleIcon from "@/assets/icon/female_icon.png";
// import editIcon from "@/assets/icon/edit_icon.png";
// import { useAuth } from "@/contexts/AuthContext";

// const MyPage = function () {
//   const [userData, setUserData] = useState(null);
//   const [userTeam, setUserTeam] = useState(null);
//   const [showEditModal, setShowEditModal] = useState(false);
//   const [selectedTeamId, setSelectedTeamId] = useState(null);
//   const curYear = new Date().getFullYear();
//   const { updateUser } = useAuth();

//   const handleModalUpdate = async (updated) => {
//     try {
//       updateUser(updated);
//       const userId = localStorage.getItem("userId");
//       if (!userId) return;

//       const { data } = await axios.get(`/users/${userId}/profile`);
//       setUserData(data);
//     } catch (e) {
//       console.error("프로필 재조회 실패:", e);
//     }
//   };

//   useEffect(() => {
//     // 로컬 스토리지에서 userId 가져오기
//     const userId = localStorage.getItem("userId");

//     // 로그인 확인
//     if (!userId) {
//       alert("로그인이 필요한 서비스 입니다.");
//       return;
//     }

//     // 사용자 정보 요청
//     axios
//       .get(`/users/${userId}/profile`)
//       .then((res) => {
//         setUserData(res.data);
//       })
//       .catch((err) => {
//         console.error("사용자 정보 에러:", err);
//       });

//     // 내가 가입한 팀 정보 요청
//     axios
//       .get(`/users/${userId}/teams`)
//       .then((res) => {
//         setUserTeam(res.data);
//       })
//       .catch((err) => {
//         console.error("팀 정보 에러:", err);
//       });
//   }, []);

//   // 두 API가 완료되지 않으면 “로딩 중...” 문구를 보여준다.
//   if (!userData || !userTeam) {
//     return <div className="text-center mt-20">로딩 중...</div>;
//   }

//   return (
//     <div className="flex flex-col items-center gap-[15px]">
//       {/* 회원 정보 카드 */}
//       <div className="relative w-full h-[220px] overflow-hidden shadow-xl">
//         {/* 배경 이미지 + 투명도 */}
//         <div
//           className="absolute inset-0 bg-cover bg-center opacity-60"
//           style={{ backgroundImage: `url(${profileBg})` }}
//         ></div>

//         {/* 콘텐츠 오버레이 */}
//         <div className="absolute inset-0 z-10 flex items-center justify-between w-full max-w-[1300px] mx-auto px-6">
//           {/* 왼쪽: 프로필 */}
//           <div className="flex items-center gap-8">
//             <img
//               src={userData.profileImage}
//               className="w-[150px] h-[150px] object-cover border border-white shadow-md rounded-lg"
//               alt="프로필"
//             />
//             <div className="text-white space-y-2">
//               <h2 className="text-4xl font-bold flex items-center gap-2">
//                 {userData.nickname}
//                 <img
//                   src={userData.gender === "FEMALE" ? femaleIcon : maleIcon}
//                   alt="성별"
//                   className="w-5 h-5"
//                 />
//                 <img
//                   src={editIcon}
//                   alt="수정"
//                   className="w-6 h-6 ml-10 cursor-pointer"
//                   onClick={() => setShowEditModal(true)}
//                 />
//               </h2>
//               <p className="text-base flex items-center gap-2">
//                 <img src={emailIcon} alt="이메일" className="w-4 h-4" />
//                 {userData.email}
//               </p>
//               <p className="text-base flex items-center gap-2">
//                 <img src={admissionIcon} alt="가입일" className="w-4 h-4" />
//                 가입일 : {new Date(userData.createdAt).toLocaleDateString()}
//               </p>
//             </div>
//           </div>

//           {/* 오른쪽: 요약 정보 */}
//           <div className="flex gap-12 text-white text-center">
//             <div>
//               <p className="text-6xl font-bold">{userData.teamCount}</p>
//               <p className="text-m">team</p>
//             </div>
//             <div className="w-px h-35 bg-white opacity-70"></div>
//             <div>
//               <p className="text-6xl font-bold">{userData.meetingCount}</p>
//               <p className="text-m">meeting</p>
//             </div>
//             <div className="w-px h-35 bg-white opacity-70"></div>
//             <div>
//               <p className="text-6xl font-bold">{userData.attendanceCount}</p>
//               <p className="text-m">attendance</p>
//             </div>
//           </div>
//         </div>
//       </div>

//       {/* 팀 목록 - 가로 스크롤 */}
//       <div className="w-full max-w-[1300px] px-6">
//         <h3 className="text-2xl font-bold text-left mb-1">TEAM</h3>

//         {userTeam.length === 0 ? (
//           <p className="text-gray-400 italic text-center mt-4">
//             가입된 팀이 없습니다.
//           </p>
//         ) : (
//           <div className="overflow-x-auto scrollbar-hide">
//             <div className="flex mx-4 gap-2 w-max">
//               {userTeam.map((team) => (
//                 <TeamBoxCard
//                   key={team.teamId}
//                   team={team}
//                   isSelected={selectedTeamId === team.teamId} // 선택 여부 전달
//                   onCardClick={(clickedTeam) =>
//                     setSelectedTeamId(clickedTeam.teamId)
//                   }
//                 />
//               ))}
//             </div>
//           </div>
//         )}
//       </div>

//       {/* 선택된 팀의 미팅 목록 */}
//       <div className="w-full max-w-[1300px] px-6 pb-12">
//         <h3 className="text-xl font-bold mt-1 mb-4 flex items-center gap-2">
//           MEETING
//           <span className="relative group">
//             <button
//               type="button"
//               aria-label="최근 5개 회의 안내"
//               className="w-5 h-5 rounded-full border border-gray-300 text-gray-600 text-[10px] flex items-center justify-center cursor-help"
//             >
//               i
//             </button>
//             {/* tooltip */}
//             <span className="pointer-events-none absolute left-full top-1/2 -translate-y-1/2 ml-2 whitespace-nowrap rounded-md bg-black/80 text-white text-xs px-2 py-1 opacity-0 group-hover:opacity-100 transition-opacity z-10">
//               최근 5개 회의입니다.
//             </span>
//           </span>
//         </h3>

//         {selectedTeamId ? (
//           <TeamMeetingList teamId={selectedTeamId} />
//         ) : (
//           <p className="text-gray-400 italic text-center mt-4">
//             팀을 선택해주세요.
//           </p>
//         )}
//       </div>

//       {/* 회원정보 수정 모달 */}
//       {showEditModal && (
//         <EditUserModal
//           userData={userData}
//           onClose={() => setShowEditModal(false)}
//           onUpdate={handleModalUpdate}
//         />
//       )}
//     </div>
//   );
// };

// export default MyPage;

// src/pages/MyPage.jsx
import { useEffect, useState, useRef } from "react";

// ✅ 상대경로로 모두 수정 (별칭 '@' 미사용)
import TeamBoxCard from "../components/TeamBoxCard";
import TeamMeetingList from "../components/TeamMeetingList";
import axios from "../apis/axiosInstance";
import EditUserModal from "../components/EditUserModal";
import { useAuth } from "../contexts/AuthContext";

// 아이콘/이미지 (상대경로)
import profile from "@/assets/video/purple.mp4";
import emailIcon from "../assets/icon/email_icon.png";
import admissionIcon from "../assets/icon/admission_icon.png";
import maleIcon from "../assets/icon/male_icon.png";
import femaleIcon from "../assets/icon/female_icon.png";
import editIcon from "../assets/icon/edit_icon.png";

// MyPage.jsx 상단 import 추가
import { Swiper, SwiperSlide } from "swiper/react";
import { FreeMode } from "swiper/modules";
import "swiper/css";
import "swiper/css/free-mode";
import { useMemo } from "react";

const MyPage = function () {
  // ─────────────────────────────────────────────────────────────
  // 기본 상태
  // ─────────────────────────────────────────────────────────────
  const [userData, setUserData] = useState(null);
  const [userTeam, setUserTeam] = useState(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedTeamId, setSelectedTeamId] = useState(null);
  const { updateUser } = useAuth();

  // ─────────────────────────────────────────────────────────────
  // 중앙 확대/등장 애니메이션을 위한 상태 & 참조
  // (TeamBoxCard의 scale/visible을 계산해서 내려줍니다)
  // ─────────────────────────────────────────────────────────────
  const CARD_W = 198; // TeamBoxCard의 w-[198px]과 일치해야 합니다
  const GAP = 8; // gap-2 = 8px
  const ITEM_SIZE = CARD_W + GAP;

  const scrollRef = useRef(null);
  const [scales, setScales] = useState([]);
  const [visibles, setVisibles] = useState([]);

  // 중앙에 가까울수록 1.0, 멀수록 0.9로 선형 보간
  const scaleFor = (dist, viewportW) => {
    const maxDist = (viewportW / 2) * 1.0;
    const t = Math.min(1, dist / maxDist); // 0~1
    const minScale = 0.9; // 가장자리 스케일
    return minScale + (1 - minScale) * (1 - t);
  };

  // 스크롤 위치 기준으로 각 카드 스케일 재계산
  const recalcScales = () => {
    const el = scrollRef.current;
    if (!el || !userTeam) return;

    const viewportW = el.clientWidth;
    const centerX = el.scrollLeft + viewportW / 2;
    const pl = parseInt(getComputedStyle(el).paddingLeft || "0", 10);

    const next = userTeam.map((_, i) => {
      const leftX = i * ITEM_SIZE + pl;
      const cardCenterX = leftX + CARD_W / 2;
      const dist = Math.abs(cardCenterX - centerX);
      return scaleFor(dist, viewportW);
    });
    setScales(next);
  };

  // 스케일/등장 플래그 관리
  useEffect(() => {
    if (!userTeam) return;

    // 최초 visible 초기화
    setVisibles(Array(userTeam.length).fill(false));
    // 최초 스케일 계산
    recalcScales();

    const el = scrollRef.current;
    if (!el) return;

    const initVisibles = (() => {
      const viewportLeft = el.scrollLeft;
      const viewportRight = el.scrollLeft + el.clientWidth;
      const pl = parseInt(getComputedStyle(el).paddingLeft || "0", 10);
      return userTeam.map((_, i) => {
        const leftX = i * ITEM_SIZE + pl;
        const rightX = leftX + CARD_W;
        return rightX > viewportLeft - 40 && leftX < viewportRight + 40;
      });
    })();
    setVisibles(initVisibles);

    // 스크롤 시 스케일 계산 + 등장 플래그 갱신
    let ticking = false;
    const onScroll = () => {
      if (!ticking) {
        requestAnimationFrame(() => {
          recalcScales();
          ticking = false;
        });
        ticking = true;
      }

      // 화면에 들어온 카드들 visible = true
      const viewportLeft = el.scrollLeft;
      const viewportRight = el.scrollLeft + el.clientWidth;
      const pl = parseInt(getComputedStyle(el).paddingLeft || "0", 10);

      const visNow = userTeam.map((_, i) => {
        const leftX = i * ITEM_SIZE + pl;
        const rightX = leftX + CARD_W;
        // 여유 40px 범위에서 등장 처리
        return rightX > viewportLeft - 40 && leftX < viewportRight + 40;
      });

      setVisibles((prev) => prev.map((v, i) => v || visNow[i]));
    };

    el.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", recalcScales);
    return () => {
      el.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", recalcScales);
    };
  }, [userTeam]);

  // ─────────────────────────────────────────────────────────────
  // 프로필 수정 모달 저장 후 사용자 정보 재조회
  // ─────────────────────────────────────────────────────────────
  const handleModalUpdate = async (updated) => {
    try {
      updateUser(updated);
      const userId = localStorage.getItem("userId");
      if (!userId) return;

      const { data } = await axios.get(`/users/${userId}/profile`);
      setUserData(data);
    } catch (e) {
      console.error("프로필 재조회 실패:", e);
    }
  };

  // ─────────────────────────────────────────────────────────────
  // 초기 데이터 로딩: 사용자 정보 + 가입한 팀 정보
  // ─────────────────────────────────────────────────────────────
  useEffect(() => {
    const userId = localStorage.getItem("userId");

    if (!userId) {
      alert("로그인이 필요한 서비스 입니다.");
      return;
    }

    axios
      .get(`/users/${userId}/profile`)
      .then((res) => setUserData(res.data))
      .catch((err) => console.error("사용자 정보 에러:", err));

    axios
      .get(`/users/${userId}/teams`)
      .then((res) => setUserTeam(res.data))
      .catch((err) => console.error("팀 정보 에러:", err));
  }, []);

  // 로딩 처리
  if (!userData || !userTeam) {
    return <div className="text-center mt-20">로딩 중...</div>;
  }

  return (
    <div className="flex flex-col items-center gap-[15px]">
      {/* ─────────────────────────────────────────────────────────
          회원 정보 카드 (헤더)
         ───────────────────────────────────────────────────────── */}
      <div className="relative w-full h-[220px] overflow-hidden shadow-xl">
        {/* 배경 이미지 + 투명도 */}
        <video
          autoPlay
          loop
          muted
          playsInline
          preload="metadata"
          className="absolute inset-0 w-full h-full object-cover opacity-60 z-0"
        >
          <source src={profile} type="video/mp4" />
          브라우저가 video 태그를 지원하지 않습니다.
        </video>
        {/* 콘텐츠 오버레이 */}
        <div className="absolute inset-0 z-10 flex items-center justify-between w-full max-w-[1300px] mx-auto px-6">
          {/* 왼쪽: 프로필 */}
          <div className="flex items-center gap-8">
            <img
              src={userData.profileImage}
              className="w-[150px] h-[150px] object-cover border border-white shadow-md rounded-lg"
              alt="프로필"
            />
            <div className="text-white space-y-2">
              <h2 className="text-4xl font-bold flex items-center gap-2">
                {userData.nickname}
                <img
                  src={userData.gender === "FEMALE" ? femaleIcon : maleIcon}
                  alt="성별"
                  className="w-5 h-5"
                />
                <img
                  src={editIcon}
                  alt="수정"
                  className="w-6 h-6 ml-10 cursor-pointer"
                  onClick={() => setShowEditModal(true)}
                />
              </h2>
              <p className="text-base flex items-center gap-2">
                <img src={emailIcon} alt="이메일" className="w-4 h-4" />
                {userData.email}
              </p>
              <p className="text-base flex items-center gap-2">
                <img src={admissionIcon} alt="가입일" className="w-4 h-4" />
                가입일 : {new Date(userData.createdAt).toLocaleDateString()}
              </p>
            </div>
          </div>

          {/* 오른쪽: 요약 정보 */}
          <div className="flex gap-12 text-white text-center">
            <div>
              <p className="text-6xl font-bold">{userData.teamCount}</p>
              <p className="text-m">team</p>
            </div>
            <div className="w-px h-35 bg-white opacity-70"></div>
            <div>
              <p className="text-6xl font-bold">{userData.meetingCount}</p>
              <p className="text-m">meeting</p>
            </div>
            <div className="w-px h-35 bg-white opacity-70"></div>
            <div>
              <p className="text-6xl font-bold">{userData.attendanceCount}</p>
              <p className="text-m">attendance</p>
            </div>
          </div>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────
          팀 목록 - 가로 스크롤 (중앙 확대 + 등장 애니)
         ───────────────────────────────────────────────────────── */}
      <div className="w-full max-w-[1300px] px-6">
        <h3 className="text-2xl font-bold text-left mb-1">TEAM</h3>

        {userTeam.length === 0 ? (
          <p className="text-gray-400 italic text-center mt-4">
            가입된 팀이 없습니다.
          </p>
        ) : (
          <FreeModeTeamCarousel
            items={userTeam}
            selectedTeamId={selectedTeamId}
            onSelect={setSelectedTeamId}
          />
        )}
      </div>

      {/* ─────────────────────────────────────────────────────────
          선택된 팀의 미팅 목록
         ───────────────────────────────────────────────────────── */}
      <div className="w-full max-w-[1300px] px-6 pb-12">
        <h3 className="text-xl font-bold mt-1 mb-4 flex items-center gap-2">
          MEETING
          <span className="relative group">
            <button
              type="button"
              aria-label="최근 5개 회의 안내"
              className="w-5 h-5 rounded-full border border-gray-300 text-gray-600 text-[10px] flex items-center justify-center cursor-help"
            >
              i
            </button>
            {/* tooltip */}
            <span className="pointer-events-none absolute left-full top-1/2 -translate-y-1/2 ml-2 whitespace-nowrap rounded-md bg-black/80 text-white text-xs px-2 py-1 opacity-0 group-hover:opacity-100 transition-opacity z-10">
              최근 5개 회의입니다.
            </span>
          </span>
        </h3>

        {selectedTeamId ? (
          <TeamMeetingList teamId={selectedTeamId} />
        ) : (
          <p className="text-gray-400 italic text-center mt-4">
            팀을 선택해주세요.
          </p>
        )}
      </div>

      {/* ─────────────────────────────────────────────────────────
          회원정보 수정 모달
         ───────────────────────────────────────────────────────── */}
      {showEditModal && (
        <EditUserModal
          userData={userData}
          onClose={() => setShowEditModal(false)}
          onUpdate={handleModalUpdate}
        />
      )}
    </div>
  );
};

export default MyPage;

// MyPage.jsx 하단(컴포넌트 내부)에 추가: 프리모드 캐러셀 구현
function FreeModeTeamCarousel({ items, selectedTeamId, onSelect }) {
  const CARD_W = 198;
  const CARD_H = 250;
  const GAP = 20;
  const VIEW_W = 5 * (CARD_W + GAP); // ✅ 1236px: 5장 + 좌우 반장

  const swiperRef = useRef(null);
  const data = useMemo(() => items ?? [], [items]);

  // 유령 슬라이드
  const GHOST = 2;
  const slides = useMemo(() => {
    const leftGhosts = Array.from({ length: GHOST }, (_, i) => ({
      ghost: true,
      key: `gL-${i}`,
    }));
    const rightGhosts = Array.from({ length: GHOST }, (_, i) => ({
      ghost: true,
      key: `gR-${i}`,
    }));
    const real = (items ?? []).map((it, i) => ({
      ghost: false,
      it,
      key: `real-${i}`,
    }));
    return [...leftGhosts, ...real, ...rightGhosts];
  }, [items]);

  const handleInit = (sw) => {
    swiperRef.current = sw;
    sw.slideTo(GHOST, 0); // 첫 카드 중앙 시작
  };

  useEffect(() => {
    const sw = swiperRef.current;
    if (!sw || !selectedTeamId) return;
    const index = data.findIndex((t) => t.teamId === selectedTeamId);
    if (index >= 0) sw.slideTo(index, 420); // 클릭/외부 변경 시 중앙 스냅
  }, [selectedTeamId, data]);

  return (
    <div className="relative mx-auto" style={{ width: VIEW_W }}>
      <Swiper
        modules={[FreeMode]}
        onSwiper={handleInit}
        freeMode={{ enabled: true, momentum: true, sticky: true }}
        watchSlidesProgress
        centeredSlides
        // centeredSlidesBounds
        slidesPerView="auto"
        spaceBetween={GAP}
        // ✅ 오프셋 제거
        style={{ paddingTop: 4, paddingBottom: 4 }}
      >
        {data.map((team, idx) => {
          const isSelected = selectedTeamId === team.teamId;
          const handleClick = () => {
            swiperRef.current?.slideTo(idx, 420);
            onSelect?.(team.teamId);
          };
          return (
            <SwiperSlide
              key={team.teamId}
              style={{ width: CARD_W, height: CARD_H }}
              className="!w-[198px] !h-[250px] flex items-center justify-center"
            >
              <TeamBoxCard
                team={team}
                isSelected={isSelected}
                visible
                onCardClick={handleClick}
              />
            </SwiperSlide>
          );
        })}
      </Swiper>
    </div>
  );
}
