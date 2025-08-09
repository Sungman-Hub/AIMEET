// src/contexts/AuthContext.jsx
import { createContext, useContext, useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ensureMyTeams } from "../utils/myTeamsStore";
import axios from "@/apis/axiosInstance";
const AuthContext = createContext();
const baseUrl = import.meta.env.VITE_API_BASE_URL;

export const AuthProvider = ({ children }) => {
  const navigate = useNavigate();
  const [isLoggedIn, setIsLoggedIn] = useState(
    !!localStorage.getItem("accessToken")
  );

  // 알림 SSE 연결
  const [notifications, setNotifications] = useState([]);
  const eventSourceRef = useRef(null);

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
  const login = async (token, userid, nickname) => {
    localStorage.setItem("accessToken", token);
    localStorage.setItem("userId", userid);
    localStorage.setItem("nickname", nickname);
    ensureMyTeams(userid);
    setIsLoggedIn(true);
    window.dispatchEvent(new Event("storage")); // 같은 탭에서도 즉시 반영

    // Notification가져오기 및 SSE연결
    // 기존 SSE 닫기
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
    }
    // 알림 초기 로드
    try {
      const { data } = await axios.get("/notifications", {
        headers: { Authorization: `Bearer ${token}` }, // 필요하면
        withCredentials: true,
      });
      setNotifications(data); // 초기 목록 저장
      console.log(data);
    } catch (e) {
      console.error("알림 목록 불러오기 실패:", e);
    }

    // 4) SSE 구독 (EventSource)
    /**
     *  Authorization 헤더를 붙일 수 없으므로
     *  ① 쿠키 기반 인증을 쓰거나
     *  ② 쿼리 스트링으로 토큰을 넘겨야 합니다. ↓ 예시는 ②
     */
    const es = new EventSource(
      `${baseUrl}/notifications/subscribe?token=${encodeURIComponent(token)}`,
      { withCredentials: true } // 쿠키 인증이면 true
    );

    es.addEventListener("notification", (event) => {
      console.log("알림 수신됨:", event.data);
      const payload = JSON.parse(event.data);
      setNotifications((prev) => [payload, ...prev]);
    });

    es.addEventListener("connect", (event) => {
      console.log("✅ 연결 확인:", event.data); // "SSE 연결이 성공했습니다."
    });

    es.onerror = (err) => {
      console.error("SSE 오류:", err);
      es.close(); // 연결 종료(재연결 로직은 필요에 따라)
    };

    eventSourceRef.current = es; // 나중에 logout 때 닫아 주기 위해 저장
    navigate("/teams");
  };

  const logout = () => {
    // SSE연결 끊기
    eventSourceRef.current?.close();
    eventSourceRef.current = null;
    setNotifications([]);

    localStorage.clear();
    setIsLoggedIn(false);
    window.dispatchEvent(new Event("storage"));
    navigate("/");
  };

  return (
    <AuthContext.Provider
      value={{ isLoggedIn, login, logout, notifications, setNotifications }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
