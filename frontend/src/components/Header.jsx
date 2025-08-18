import React, { useState, useRef, useEffect } from "react";
import bellIcon3 from "@/assets/icon/bell_icon3.png";
import loginIcon from "@/assets/icon/login_icon2.png";
import { useAuth } from "../contexts/AuthContext";
import LoginModal from "./LoginModal";
import { useNavigate, useLocation } from "react-router-dom";
import api from "../apis/axiosInstance";
import Notification from "@/components/Notification";
import Logo from "@/components/Logo";
import { subscribeLoginModal } from "@/utils/loginModalBus";

const Header = () => {
  const { isLoggedIn, logout, user, notifications } = useAuth(); // user 정보 가져오기
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [onNotification, setOnNotification] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false); // 유저 드롭다운 메뉴 상태
  const navigate = useNavigate();
  const userMenuRef = useRef(null); // 드롭다운 영역 참조
  const { pathname } = useLocation(); // 현재 경로
  const isLanding = pathname === "/"; // 분기값만 계산
  const notificationRef = useRef(null);

  // 닉네임 가져오기
  const nickname = user?.nickname ?? "사용자";
  const profileImage = user?.profileImage; // 필요하면 사용

  const handleLogoClick = () => {
    // 로고 클릭 시 Teams로 이동
    navigate("/teams", { state: { resetFilters: true, at: Date.now() } });
  };

  const handleNotificationClick = () => {
    setOnNotification((prev) => !prev);
    // TODO: 알림 페이지 or 드롭다운 열기
  };

  const handleUserMenuClick = () => {
    if (!isLoggedIn) {
      setLoginModalOpen(true);
      return;
    }
    setUserMenuOpen((prev) => !prev);
  };

  const handleMypageClick = () => {
    setUserMenuOpen(false);
    navigate("/mypage");
  };

  const handleLoginClick = () => {
    setLoginModalOpen(true);
  };

  const handleLogoutClick = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    setUserMenuOpen(false);
    try {
      // 커스텀 axios 인스턴스 사용: Authorization 자동 첨부 + withCredentials 전송
      await api.post("/auth/logout");
    } catch (e) {
      // 서버 로그아웃 실패해도 클라이언트 상태는 정리
      console.warn("Logout API failed:", e?.response?.data || e?.message || e);
    } finally {
      logout(); // accessToken 제거 등 클라이언트 상태 정리
      setIsLoggingOut(false);
      navigate("/"); // 필요 시 메인으로 이동
    }
  };

  useEffect(() => {
    const unsubscribe = subscribeLoginModal(() => setLoginModalOpen(true));
    return unsubscribe; // 언마운트 시 정리
  }, []);

  /* ───────────────────────── 바깥 클릭 감지 */
  useEffect(() => {
    const handleClickOutside = (e) => {
      /* 유저 드롭다운 닫기 */
      if (
        userMenuOpen &&
        userMenuRef.current &&
        !userMenuRef.current.contains(e.target)
      ) {
        setUserMenuOpen(false);
      }

      /* 알림 모달 닫기 (벨 아이콘 클릭은 예외) */
      if (
        onNotification &&
        notificationRef.current &&
        !notificationRef.current.contains(e.target) &&
        !e.target.closest("[data-bell]") // ← 벨 아이콘
      ) {
        setOnNotification(false);
      }
    };

    /* 둘 중 하나라도 열려 있으면 리스너 등록 */
    if (userMenuOpen || onNotification) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [userMenuOpen, onNotification]);

  useEffect(() => {
    const open = () => setLoginModalOpen(true);
    window.addEventListener("aimeet:open-login-modal", open);
    return () => window.removeEventListener("aimeet:open-login-modal", open);
  }, []);

  // 모든 훅 호출 후에 렌더링 분기
  if (isLanding) return null;

  return (
    <>
      <header className="w-full h-16 bg-[#FFFFFF] shadow-md">
        <div className="max-w-[1270px] w-full mx-auto px-6 flex items-center justify-between h-full">
          {/* 좌측 로고 */}
          <Logo size={33} onClick={handleLogoClick} aria-label="홈으로 이동" />

          {/* 우측 아이콘들 */}
          <div className="flex items-center gap-5">
            {/* 유저 메뉴 */}
            {isLoggedIn ? (
              <div className="relative" ref={userMenuRef}>
                {/* 유저 닉네임 버튼 */}
                <div
                  className="flex items-center gap-1 px-3 py-2 rounded-lg cursor-pointer hover:bg-gray-100 transition-colors"
                  onClick={handleUserMenuClick}
                >
                  <span className="text-[16px] font-[500] text-gray-700">
                    {nickname || "사용자"}님
                  </span>
                  <svg
                    className={`w-4 h-4 text-gray-500 transition-transform ${
                      userMenuOpen ? "rotate-180" : ""
                    }`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M19 9l-7 7-7-7"
                    />
                  </svg>
                </div>

                {/* 드롭다운 메뉴 */}
                {userMenuOpen && (
                  <div className="absolute right-0 mt-2 w-36 bg-gray-50 border border-gray-200 rounded-lg shadow-lg z-50">
                    <div className="py-2">
                      <button
                        onClick={handleMypageClick}
                        className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors"
                      >
                        마이페이지
                      </button>
                      <button
                        onClick={handleLogoutClick}
                        disabled={isLoggingOut}
                        className={`w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors ${
                          isLoggingOut ? "opacity-50 cursor-not-allowed" : ""
                        }`}
                      >
                        {isLoggingOut ? "로그아웃 중..." : "로그아웃"}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              /* 로그인 아이콘 */
              <button
                onClick={handleLoginClick}
                className="flex items-center gap-1 bg-transparent p-0 border-none text-[16px] font-[500] text-gray-700 hover:text-gray-900 transition-colors"
                style={{ background: "transparent" }} // 혹시 브라우저 기본 스타일 제거용
              >
                로그인
                {/* <img src={loginIcon} alt="" className="w-5 h-5" /> */}
              </button>
            )}

            {/* 알림 아이콘 */}
            <div className="relative">
              {isLoggedIn && (
                <button
                  type="button"
                  onClick={handleNotificationClick}
                  className="relative bg-transparent p-0 border-none outline-none"
                  aria-label={`알림 ${notifications.length}개`}
                  data-bell // 바깥 클릭 예외 처리를 위한 마커
                >
                  <img
                    src={bellIcon3}
                    alt="알림"
                    className="w-5 h-5 mt-2 cursor-pointer"
                  />

                  {/* 배지: 알림이 있을 때만 표시 */}
                  {notifications.length > 0 && (
                    <span
                      className="
                        absolute -top-0 -right-2
                        min-w-3.5 h-3.5 px-1
                        rounded-full
                        bg-red-500 text-white
                        text-[10px] leading-4
                        text-center
                        select-none
                      "
                    >
                      {notifications.length > 99 ? "99+" : notifications.length}
                    </span>
                  )}
                </button>
              )}

              {onNotification && (
                <div ref={notificationRef}>
                  <Notification />
                </div>
              )}
            </div>
          </div>

          <LoginModal
            isOpen={loginModalOpen}
            loginModalClose={() => setLoginModalOpen(false)}
          />
        </div>
      </header>
      <div className="w-full h-px bg-gray-300"></div>
    </>
  );
};

export default Header;
