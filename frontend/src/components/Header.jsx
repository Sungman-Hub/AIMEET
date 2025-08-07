import React, { useState } from "react";
import logo from "@/assets/icon/logo_purple.svg";
import bellIcon from "@/assets/icon/bell_icon.svg";
import bellIcon2 from "@/assets/icon/bell_icon2.svg";
import mypageIcon from "@/assets/icon/my_page_icon.svg";
import logoutIcon from "@/assets/icon/logout_icon.svg";
import loginIcon from "@/assets/icon/login_icon.svg";
import { useAuth } from "../contexts/AuthContext";
import LoginModal from "./LoginModal";
import { useNavigate } from "react-router-dom";
import api from "../apis/axiosInstance";
import Notification from "@/components/Notification";

const Header = () => {
  const { isLoggedIn, logout } = useAuth();
  const [hasNotification, setHasNotification] = useState(false);
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const navigate = useNavigate();
  const [onNotification, setOnNotification] = useState(false);

  const handleLogoClick = () => {
    // 로고 클릭 시 메인으로 이동
    navigate("/");
  };

  const handleNotificationClick = () => {
    console.log("알림 아이콘 클릭");
    setOnNotification((prev) => !prev);
    // TODO: 알림 페이지 or 드롭다운 열기
  };

  const handleUserClick = () => {
    if (!isLoggedIn) {
      setLoginModalOpen(true);
      return;
    }
    navigate("/mypage");
  };

  const handleLoginClick = () => {
    setLoginModalOpen(true);
  };

  const handleLogoutClick = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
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

  return (
    <header className="w-full h-16 bg-[#FFFFFF] px-6 flex items-center justify-between">
      {/* 좌측 로고 */}
      <div
        className="flex items-center gap-2 cursor-pointer"
        onClick={handleLogoClick}
        aria-label="홈으로 이동"
      >
        <img src={logo} alt="logo" className="pb-2" />
      </div>

      {/* 우측 아이콘들 */}
      <div className="flex items-center gap-5">
        {/* 알림 아이콘 */}
        <div className="relative">
          {isLoggedIn && (
            <img
              src={hasNotification ? bellIcon2 : bellIcon}
              alt="알림"
              className="w-5 h-5 cursor-pointer"
              onClick={handleNotificationClick}
            />
          )}
          {onNotification && <Notification />}
        </div>
        {/* 유저 아이콘 */}
        {isLoggedIn ? (
          <img
            src={mypageIcon}
            alt="마이페이지"
            className="w-5 h-5 cursor-pointer"
            onClick={handleUserClick}
          />
        ) : null}

        {/* 로그인/로그아웃 아이콘 */}
        {isLoggedIn ? (
          <img
            src={logoutIcon}
            alt="로그아웃"
            className={`w-5 h-5 cursor-pointer ${
              isLoggingOut ? "opacity-50 pointer-events-none" : ""
            }`}
            onClick={handleLogoutClick}
            aria-disabled={isLoggingOut}
          />
        ) : (
          <img
            src={loginIcon}
            alt="로그인"
            className="w-5 h-5 cursor-pointer"
            onClick={handleLoginClick}
          />
        )}
      </div>

      <LoginModal
        isOpen={loginModalOpen}
        loginModalClose={() => setLoginModalOpen(false)}
      />
    </header>
  );
};

export default Header;
