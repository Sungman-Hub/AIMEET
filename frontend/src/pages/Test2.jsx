import TeamListCard from "../components/TeamListCard";
import TeamBoxCard from "../components/TeamBoxCard";
import TeamMeetingList from "../components/TeamMeetingList";
import axios from "@/apis/axiosInstance";
import { Button } from "../components/Button";
import defaultProfile from "@/assets/icon/logo_purple.svg";
import { useEffect, useState } from "react";
import EditUserModal from "../components/EditUserModal";
import profileBg from "@/assets/icon/profile_background.png";
import emailIcon from "@/assets/icon/email_icon.png";
import admissionIcon from "@/assets/icon/admission_icon.png";
import maleIcon from "@/assets/icon/male_icon.png";
import femaleIcon from "@/assets/icon/female_icon.png";
import editIcon from "@/assets/icon/edit_icon.png";

//
import { Swiper, SwiperSlide } from "swiper/react";
import { Mousewheel, FreeMode } from "swiper/modules";
import "swiper/css";
import "swiper/css/mousewheel";
import "swiper/css/free-mode";
import "./TeamSwiper.css"; // 스타일 분리
//
const MyPage = function () {
  const [userData, setUserData] = useState(null);
  const [userTeam, setUserTeam] = useState(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedTeamId, setSelectedTeamId] = useState(null);
  const curYear = new Date().getFullYear();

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
        <div
          className="absolute inset-0 bg-cover bg-center opacity-60"
          style={{ backgroundImage: `url(${profileBg})` }}
        ></div>

        {/* 콘텐츠 오버레이 */}
        <div className="absolute inset-0 z-10 flex items-center justify-between w-full max-w-[1300px] mx-auto px-6">
          {/* 왼쪽: 프로필 */}
          <div className="flex items-center gap-8">
            <img
              src={userData.profileImage || defaultProfile}
              onError={(e) => (e.currentTarget.src = defaultProfile)}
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
              <p className="text-6xl font-bold">{userData.attendenceCount}</p>
              <p className="text-m">attendance</p>
            </div>
          </div>
        </div>
      </div>

      {/* 팀 목록 - 가로 스크롤 */}
      <div className="w-full max-w-[1300px] px-6">
        <h3 className="text-2xl font-bold text-left mb-1">TEAM</h3>

        <Swiper
          modules={[Mousewheel, FreeMode]}
          direction="horizontal"
          slidesPerView={"auto"}
          centeredSlides={true}
          spaceBetween={20}
          freeMode={true}
          freeModeMomentum={true}
          freeModeMomentumRatio={0.5}
          mousewheel={true}
          speed={400}
          loop={false}
          watchSlidesProgress={true}
          onProgress={(swiper) => {
            const swiperRect = swiper.el.getBoundingClientRect();
            const viewportCenter = swiperRect.left + swiperRect.width / 2;

            swiper.slides.forEach((slide) => {
              const rect = slide.getBoundingClientRect();
              const slideCenter = rect.left + rect.width / 2;
              const dist = Math.abs(viewportCenter - slideCenter);

              const maxDist = swiperRect.width / 2;
              const ratio = Math.min(dist / maxDist, 1);

              const scale = 1.1 - ratio * 0.25; // 중앙 1.1 → 양끝 0.85
              const blur = ratio * 3; // 중앙 0px → 양끝 3px
              const opacity = 1 - ratio * 0.4; // 중앙 1 → 양끝 0.6

              slide.style.transform = `scale(${scale})`;
              slide.style.filter = `blur(${blur}px)`;
              slide.style.opacity = opacity;
              slide.style.transition = "none"; // 이동 중 즉시 반영
            });
          }}
          onSetTransition={(swiper, duration) => {
            // 스크롤 멈췄을 때만 부드럽게 전환
            swiper.slides.forEach((slide) => {
              slide.style.transition = `transform ${duration}ms ease, filter ${duration}ms ease, opacity ${duration}ms ease`;
            });
          }}
        >
          {userTeam.map((team) => (
            <SwiperSlide key={team.teamId} className="team-slide">
              <TeamBoxCard
                team={team}
                isSelected={selectedTeamId === team.teamId}
                onCardClick={(clickedTeam) =>
                  setSelectedTeamId(clickedTeam.teamId)
                }
              />
            </SwiperSlide>
          ))}
        </Swiper>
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
          userData={userData}
          onClose={() => setShowEditModal(false)}
          onUpdate={(updated) => setUserData(updated)}
        />
      )}
    </div>
  );
};

export default MyPage;
