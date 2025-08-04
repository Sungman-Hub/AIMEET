import React, { useState } from "react";
import logo from "@/assets/icon/logo_purple.svg";
import bellIcon from "@/assets/icon/bell_icon.svg";
import bellIcon2 from "@/assets/icon/bell_icon2.svg";
import mypageIcon from "@/assets/icon/my_page_icon.svg";
import logoutIcon from "@/assets/icon/logout_icon.svg";
import loginIcon from "@/assets/icon/login_icon.svg";
import { useAuth } from "../contexts/AuthContext";
import LoginModal from "./LoginModal";
import { Navigate, useNavigate } from "react-router-dom";

const Header = () => {
  const { isLoggedIn, logout } = useAuth();
  const [hasNotification, setHasNotification] = useState(false);
  // 로그인 모달을 띄울 변수 설정
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogoClick = () => {
    console.log("로고 클릭");
  };

  const handleNotificationClick = () => {
    console.log("알림 아이콘 클릭");
  };

  const handleUserClick = () => {
    console.log("마이페이지 클릭");
    navigate("/mypage");
  };

  const handleLoginClick = () => {
    // Login icon이 클릭되면 모달을 띄워야함
    // 그러기 위해서 loginModalOpen을 true로 바꿔줘야함
    setLoginModalOpen(true);
  };

  const handleLogoutClick = () => {
    logout();
  };

  return (
    <header className="w-full h-16 bg-[#FFFFFF] px-6 flex items-center justify-between">
      {/* 좌측 로고 */}
      <div
        className="flex items-center gap-2 cursor-pointer"
        onClick={handleLogoClick}
      >
        <img src={logo} alt="logo" className="pb-2" />
      </div>

      {/* 우측 아이콘들 */}
      <div className="flex items-center gap-5">
        {/* 알림 아이콘 */}
        {isLoggedIn ? (
          <img
            src={hasNotification ? bellIcon2 : bellIcon}
            alt="알림"
            className="w-5 h-5 cursor-pointer"
            onClick={handleNotificationClick}
          />
        ) : (
          ""
        )}

        {/* 유저 아이콘 */}
        {isLoggedIn ? (
          <img
            src={mypageIcon}
            alt="유저"
            className="w-5 h-5 cursor-pointer"
            onClick={handleUserClick}
          />
        ) : (
          ""
        )}

        {/* 로그인/로그아웃 아이콘 */}
        {isLoggedIn ? (
          <img
            src={logoutIcon}
            alt="로그아웃"
            className="w-5 h-5 cursor-pointer"
            onClick={handleLogoutClick}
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
