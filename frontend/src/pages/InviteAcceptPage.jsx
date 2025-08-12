// src/pages/InviteAcceptPage.jsx
import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import axios from "@/apis/axiosInstance";
import {
    getInviteTokenFromSearch,
    storePendingInvite,
} from "@/utils/invite";

/**
 * 동작:
 * - /invite?token=... 으로 접근 시
 *   1) token 없으면 홈으로 이동
 *   2) 로그인 O(accessToken 존재) → 즉시 POST /invites/accept
 *   3) 로그인 X → sessionStorage에 token 저장 후 /login?next=(원래주소) 로 이동
 */
export default function InviteAcceptPage() {
    const location = useLocation();
    const navigate = useNavigate();
    const [phase, setPhase] = useState("init"); // init | calling | done | error

    const inviteToken = useMemo(
        () => getInviteTokenFromSearch(location.search),
        [location.search]
    );

    useEffect(() => {
        const accessToken = localStorage.getItem("accessToken");

        // 1) 토큰 검증
        if (!inviteToken) {
            setPhase("error");
            navigate("/", { replace: true });
            return;
        }

        // 2) 비로그인 → 로그인으로 보내되, 초대 토큰 임시 보관 + next 파라미터 세팅
        if (!accessToken) {
            storePendingInvite(inviteToken);
            sessionStorage.setItem("nextAfterLogin", `/invite?token=${inviteToken}`);
            window.dispatchEvent(new CustomEvent("aimeet:open-login-modal"));
            const next = encodeURIComponent(`/invite?token=${inviteToken}`);
            navigate(`/login?next=${next}`, { replace: true });
            return;
        }

        // 3) 로그인 상태 → 즉시 수락 API
        const doAccept = async () => {
            setPhase("calling");
            try {
                const { data } = await axios.post("/invites/accept", { inviteToken });
                setPhase("done");
                // 백엔드에서 teamId를 반환한다고 가정
                const teamId = data?.teamId;
                if (teamId) {
                    navigate(`/teams/${teamId}`, { replace: true });
                } else {
                    // teamId가 없으면 기본 팀 목록으로 이동
                    navigate("/teams", { replace: true });
                }
            } catch (err) {
                console.error("초대 수락 실패:", err);
                setPhase("error");
                // 상황에 따라 만료/중복 등 에러 메시지 처리
                navigate("/", { replace: true });
            }
        };
        doAccept();
    }, [inviteToken, navigate]);

    return (
        <div className="p-6 text-sm text-gray-600">
            {phase === "init" && "초기화 중…"}
            {phase === "calling" && "초대 수락 처리 중…"}
            {phase === "done" && "완료되었습니다. 이동합니다…"}
            {phase === "error" && "초대 처리 중 오류가 발생했습니다."}
        </div>
    );
}
