// src/contexts/AuthContext.jsx
import { createContext, useContext, useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ensureMyTeams } from "../utils/myTeamsStore";
import axios from "@/apis/axiosInstance";
import { toast } from "react-toastify";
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

  const bootstrapAuth = async (token, userid) => {
    /* ❸ 알림 초기 로드 */
    try {
      const { data } = await axios.get("/notifications", {
        headers: { Authorization: `Bearer ${token}` },
        withCredentials: true,
      });
      setNotifications(data);
    } catch (e) {
      console.error("알림 목록 불러오기 실패:", e);
    }

    /* ❹ SSE 구독 */
    const es = new EventSource(
      `${baseUrl}/notifications/subscribe?token=${encodeURIComponent(token)}`,
      { withCredentials: true }
    );

    es.addEventListener("notification", (ev) => {
      const payload = JSON.parse(ev.data);
      setNotifications((prev) => [payload, ...prev]);
      toast.info(payload.message);           // ← 토스트
    });

    es.addEventListener("connect", (ev) =>
      console.log("✅ SSE 연결:", ev.data)
    );
    es.onerror = (err) => {
      console.error("SSE 오류:", err);
      es.close();
    };

    eventSourceRef.current = es;             // 전역 ref 저장
  };

  /* ───────────────────────── ③ 새로고침 부트스트랩 ───────────────────────── */
  useEffect(() => {
    const token = localStorage.getItem("accessToken");
    const userid = localStorage.getItem("userId");
    if (token && userid && !eventSourceRef.current) {
      setIsLoggedIn(true);              // 헤더 등 즉시 반영
      bootstrapAuth(token, userid);     // 알림·SSE 복구
    }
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
    await bootstrapAuth(token, userid);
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
