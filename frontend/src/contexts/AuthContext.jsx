// src/contexts/AuthContext.jsx
import { createContext, useContext, useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ensureMyTeams } from "../utils/myTeamsStore";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const navigate = useNavigate();
    const [isLoggedIn, setIsLoggedIn] = useState(
        !!localStorage.getItem("accessToken")
    );

    /* 다른 탭에서 logout → storage 이벤트 수신 */
    useEffect(() => {
        const handler = (e) => {
            if (e.key === "accessToken") {
                setIsLoggedIn(!!e.newValue);
            }
        };
        window.addEventListener("storage", handler);
        return () => window.removeEventListener("storage", handler);
    }, []);

    /* 로그인 / 로그아웃 헬퍼 */
    const login = (token, userid) => {
        localStorage.setItem("accessToken", token);
        localStorage.setItem("userId", userid);
        ensureMyTeams(userid);
        setIsLoggedIn(true);
        window.dispatchEvent(new Event("storage")); // 같은 탭에서도 즉시 반영
    };
    const logout = () => {
        localStorage.clear();
        setIsLoggedIn(false);
        window.dispatchEvent(new Event("storage"));
        navigate("/");
    };

    return (
        <AuthContext.Provider value={{ isLoggedIn, login, logout }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);
