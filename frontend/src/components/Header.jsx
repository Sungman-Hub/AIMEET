import React, { useState } from "react";
import logo from "@/assets/icon/logo_purple.svg";
import bellIcon from "@/assets/icon/bell_icon.svg";
import bellIcon2 from "@/assets/icon/bell_icon2.svg";
import mypageIcon from "@/assets/icon/my_page_icon.svg";
import logoutIcon from "@/assets/icon/logout_icon.svg";
import loginIcon from "@/assets/icon/login_icon.svg";

const Header = () => {
    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const [hasNotification, setHasNotification] = useState(false);

    const handleLogoClick = () => {
        console.log("로고 클릭");
    };

    const handleNotificationClick = () => {
        console.log("알림 아이콘 클릭");
    };

    const handleUserClick = () => {
        console.log("마이페이지 클릭");
    };

    const handleLoginClick = () => {
        console.log("로그인 클릭");
    };

    const handleLogoutClick = () => {
        console.log("로그아웃 클릭");
    };

    return (
        <header className="w-full h-16 bg-[#FFFFFF] px-6 flex items-center justify-between">
            {/* 좌측 로고 */}
            <div className="flex items-center gap-2 cursor-pointer" onClick={handleLogoClick}>
                <img src={logo} alt="logo" className="pt-5" />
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
                ) : ("")}


                {/* 유저 아이콘 */}
                {isLoggedIn ? (
                    <img
                        src={mypageIcon}
                        alt="유저"
                        className="w-5 h-5 cursor-pointer"
                        onClick={handleUserClick}
                    />
                ) : ("")}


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
        </header>
    );
};

export default Header;
