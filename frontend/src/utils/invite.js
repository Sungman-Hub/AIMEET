// src/utils/invite.js

/** URLSearchParams에서 초대 토큰 추출 */
export const getInviteTokenFromSearch = (search = window.location.search) => {
  const sp = new URLSearchParams(search);
  return sp.get("token") || "";
};

/** 로그인 전 임시 보관 (탭 독립: sessionStorage 사용) */
const PENDING_KEY = "pendingInviteToken";
export const storePendingInvite = (token) => {
  if (token) sessionStorage.setItem(PENDING_KEY, token);
};
export const peekPendingInvite = () => sessionStorage.getItem(PENDING_KEY) || "";
export const clearPendingInvite = () => sessionStorage.removeItem(PENDING_KEY);

/**
 * 로그인 이후 자동 처리:
 * - sessionStorage에 보관된 초대 토큰이 있으면 POST /invites/accept 호출
 * - 성공/실패와 관계없이 보관 토큰은 제거
 * - 호출 결과(true/false)를 반환해 UI가 후속 처리 가능하게 함
 */
export const acceptPendingInviteIfAny = async (axiosInstance) => {
  const token = peekPendingInvite();
  if (!token) return false;
  try {
    await axiosInstance.post("/invites/accept", { inviteToken: token });
    return true;
  } catch (err) {
    console.error("자동 초대 수락 실패:", err);
    return false;
  } finally {
    clearPendingInvite();
  }
};
