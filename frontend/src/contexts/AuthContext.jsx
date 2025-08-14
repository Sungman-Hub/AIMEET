// src/contexts/AuthContext.jsx
import { createContext, useContext, useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ensureMyTeams } from "../utils/myTeamsStore";
import axios from "@/apis/axiosInstance";
import { toast } from "react-toastify";
import { acceptPendingInviteIfAny } from "../utils/invite";

const AuthContext = createContext();
const baseUrl = import.meta.env.VITE_API_BASE_URL;

export const AuthProvider = ({ children }) => {
  const navigate = useNavigate();

  const [isLoggedIn, setIsLoggedIn] = useState(
    !!localStorage.getItem("accessToken")
  );

  // 전역 사용자 프로필 상태
  const [user, setUser] = useState(null);

  // 알림 SSE 연결
  const [notifications, setNotifications] = useState([]);
  const eventSourceRef = useRef(null);

  /* 다른 탭에서 logout → storage 이벤트 수신 */
  useEffect(() => {
    const handler = async (e) => {
      if (e.key === "accessToken") {
        const hasToken = !!e.newValue;
        setIsLoggedIn(hasToken);
        if (!hasToken) {
          // 토큰이 사라졌다면 사용자도 비움
          setUser(null);
          // SSE 끊기
          eventSourceRef.current?.close();
          eventSourceRef.current = null;
          setNotifications([]);
        } else {
          // 다른 탭에서 로그인되었다면 현재 탭도 부트스트랩
          const token = localStorage.getItem("accessToken");
          const userId = localStorage.getItem("userId");
          if (token && userId) {
            await bootstrapAuth(token, userId);
            await fetchAndSetProfile(userId); // 프로필 동기화
            try {
              await acceptPendingInviteIfAny(axios);
            } catch {}
          }
        }
      }

      // nickname 변경 시에도 동기화(옵션)
      if (e.key === "nickname" && user) {
        setUser((prev) => (prev ? { ...prev, nickname: e.newValue } : prev));
      }
    };
    window.addEventListener("storage", handler);
    return () => window.removeEventListener("storage", handler);
  }, [user]);

  // 프로필 불러오기
  const fetchAndSetProfile = async (userId) => {
    try {
      const { data } = await axios.get(`/users/${userId}/profile`);
      setUser(data);

      localStorage.setItem("nickname", data.nickname ?? "");
      if (data.userId) localStorage.setItem("userId", data.userId);
      if (data.profileImage)
        localStorage.setItem("profileImage", data.profileImage);
    } catch (e) {
      console.error("프로필 불러오기 실패:", e);
    }
  };

  const bootstrapAuth = async (token, userId) => {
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
      toast.info(payload.message); // ← 토스트
    });

    es.addEventListener("connect", (ev) =>
      console.log("✅ SSE 연결:", ev.data)
    );
    es.onerror = (err) => {
      console.error("SSE 오류:", err);
      es.close();
    };

    eventSourceRef.current = es; // 전역 ref 저장
  };

  /* ───────────────────────── ③ 새로고침 부트스트랩 ───────────────────────── */
  useEffect(() => {
    const token = localStorage.getItem("accessToken");
    const userId = localStorage.getItem("userId");
    if (token && userId && !eventSourceRef.current) {
      setIsLoggedIn(true); // 헤더 등 즉시 반영
      fetchAndSetProfile(userId); // 프로필 복구
      bootstrapAuth(token, userId); // 알림·SSE 복구
      acceptPendingInviteIfAny(axios).catch(() => {});
    }
  }, []);

  /* 로그인 / 로그아웃 헬퍼 */
  const login = async (token, userId, nickname) => {
    localStorage.setItem("accessToken", token);
    localStorage.setItem("userId", userId);
    if (nickname) localStorage.setItem("nickname", nickname);

    ensureMyTeams(userId);
    setIsLoggedIn(true);

    // 기존 SSE 닫고 재연결
    if (eventSourceRef.current) eventSourceRef.current.close();
    await bootstrapAuth(token, userId);

    // 🔥 로그인 직후 신뢰 가능한 서버 데이터로 프로필 채우기
    await fetchAndSetProfile(userId);

    try {
      await acceptPendingInviteIfAny(axios);
    } catch (e) {
      console.error("로그인 후 초대 자동 수락 실패:", e);
    }

    const next = sessionStorage.getItem("nextAfterLogin");
    if (next) sessionStorage.removeItem("nextAfterLogin");

    // 같은 탭에서도 헤더 등 즉시 반영(필요시)
    window.dispatchEvent(new Event("storage"));

    navigate(next || "/teams");
  };

  const logout = () => {
    // SSE연결 끊기
    eventSourceRef.current?.close();
    eventSourceRef.current = null;
    setNotifications([]);

    localStorage.clear();
    setIsLoggedIn(false);
    setUser(null);

    window.dispatchEvent(new Event("storage"));
    navigate("/");
  };

  // 마이페이지 저장 성공 시 호출할 전역 업데이트 함수 (핵심)
  const updateUser = (nextUser) => {
    setUser(nextUser);
    // 다탭 일관성 위해 표시용 필드도 저장
    if (nextUser?.nickname) localStorage.setItem("nickname", nextUser.nickname);
    if (nextUser?.userId) localStorage.setItem("userId", nextUser.userId);
    if (nextUser?.profileImage) {
      localStorage.setItem("profileImage", nextUser.profileImage);
    } else {
      localStorage.removeItem("profileImage");
    }
  };

  return (
    <AuthContext.Provider
      value={{
        isLoggedIn,
        setIsLoggedIn,
        user,
        updateUser,
        login,
        logout,
        notifications,
        setNotifications,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
