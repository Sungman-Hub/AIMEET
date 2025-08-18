import { useMemo, useRef, useEffect, useState } from "react";
import TeamBoxCard from "../components/TeamBoxCard";
import TeamMeetingList from "../components/TeamMeetingList";
import axios from "@/apis/axiosInstance";
import EditUserModal from "../components/EditUserModal";
import profile from "@/assets/video/purple.mp4";
import { Swiper, SwiperSlide } from "swiper/react";
import { FreeMode } from "swiper/modules";
import "swiper/css";
import "swiper/css/free-mode";

import emailIcon from "@/assets/icon/email_icon.png";
import admissionIcon from "@/assets/icon/admission_icon.png";
import maleIcon from "@/assets/icon/male_icon.png";
import femaleIcon from "@/assets/icon/female_icon.png";
import editIcon from "@/assets/icon/edit_icon.png";
import { useAuth } from "@/contexts/AuthContext";

const MyPage = function () {
  const [userData, setUserData] = useState(null);
  const [userTeam, setUserTeam] = useState(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedTeamId, setSelectedTeamId] = useState(null);
  const { updateUser } = useAuth();
  const leaderCount = useRef(0);

  const userId = localStorage.getItem("userId");
  const currentUserId = Number(userId || 0);

  const handleModalUpdate = async (updated) => {
    try {
      updateUser(updated);
      if (!userId) return;

      const { data } = await axios.get(`/users/${userId}/profile`);
      setUserData(data);
    } catch (e) {
      console.error("프로필 재조회 실패:", e);
    }
  };

  useEffect(() => {
    // 로컬 스토리지에서 userId 가져오기
    const userId = localStorage.getItem("userId");

    // 로그인 확인
    if (!userId) {
      alert("로그인이 필요한 서비스 입니다.");
      return;
    }

    // 사용자 정보 요청
    axios
      .get(`/users/${userId}/profile`)
      .then((res) => {
        setUserData(res.data);
      })
      .catch((err) => {
        console.error("사용자 정보 에러:", err);
      });

    // 내가 가입한 팀 정보 요청
    axios
      .get(`/users/${userId}/teams`)
      .then((res) => {
        setUserTeam(res.data);
        leaderCount.current = res.data.filter(
          (m) => m.leaderId == userId
        ).length;
      })
      .catch((err) => {
        console.error("팀 정보 에러:", err);
      });
  }, []);

  // 두 API가 완료되지 않으면 “로딩 중...” 문구를 보여준다.
  if (!userData || !userTeam) {
    return <div className="text-center mt-20">로딩 중...</div>;
  }

  return (
    <div className="flex flex-col items-center gap-[15px]">
      {/* 회원 정보 카드 */}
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

      {/* 팀 목록 - 가로 스크롤 */}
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
            currentUserId={currentUserId}
          />
        )}
      </div>

      {/* 선택된 팀의 미팅 목록 */}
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

      {/* 회원정보 수정 모달 */}
      {showEditModal && (
        <EditUserModal
          count={leaderCount.current}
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
function FreeModeTeamCarousel({ items, selectedTeamId, onSelect, currentUserId }) {
  const CARD_W = 198;
  const CARD_H = 250;
  const GAP = 20;
  const VIEW_W = 5 * (CARD_W + GAP); // ✅ 1236px: 5장 + 좌우 반장

  const swiperRef = useRef(null);
  const data = useMemo(() => items ?? [], [items]);

  // 유령 슬라이드 개수(현재 미사용)
  const GHOST = 2;
  // const curYear = new Date().getFullYear();
  // // 유령 슬라이드
  // const slides = useMemo(() => {
  //   const leftGhosts = Array.from({ length: GHOST }, (_, i) => ({
  //     ghost: true,
  //     key: `gL-${i}`,
  //   }));
  //   const rightGhosts = Array.from({ length: GHOST }, (_, i) => ({
  //     ghost: true,
  //     key: `gR-${i}`,
  //   }));
  //   const real = (items ?? []).map((it, i) => ({
  //     ghost: false,
  //     it,
  //     key: `real-${i}`,
  //   }));
  //   return [...leftGhosts, ...real, ...rightGhosts];
  // }, [items]);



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

  const slidePrev = () => {
    const sw = swiperRef.current;
    if (!sw) return;
    sw.slidePrev(420);
  };

  const slideNext = () => {
    const sw = swiperRef.current;
    if (!sw) return;
    sw.slideNext(420);
  };

  return (
    <div className="relative mx-auto" style={{ width: VIEW_W }}>
      <button
        type="button"
        aria-label="이전 팀"
        onClick={slidePrev}
        className="absolute top-1/2 -translate-y-1/2 -left-10 z-10 p-2 rounded-full bg-white/80 hover:bg-white shadow border border-gray-200"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M15 6L9 12L15 18" stroke="#111827" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </button>
      <button
        type="button"
        aria-label="다음 팀"
        onClick={slideNext}
        className="absolute top-1/2 -translate-y-1/2 -right-10 z-10 p-2 rounded-full bg-white/80 hover:bg-white shadow border border-gray-200"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M9 6L15 12L9 18" stroke="#111827" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </button>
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
        style={{ paddingTop: 4, paddingBottom: 5 }}
      >
        {data.map((team, idx) => {
          const isSelected = selectedTeamId === team.teamId;
          const isLeader = Number(team.leaderId) === Number(currentUserId); //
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
                isLeader={isLeader}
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
