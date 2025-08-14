// src/pages/InviteAcceptPage.jsx
import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import axios from "@/apis/axiosInstance";
import { toast } from "react-toastify";
import { getInviteTokenFromSearch, storePendingInvite } from "@/utils/invite";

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

        // 3) 로그인 상태 → 수락 API
        const doAccept = async () => {
        setPhase("calling");
        try {
            const { data } = await axios.post("/invites/accept", { inviteToken });
            const o = data?.outcome;

            if (o === "JOINED" || o === "ALREADY_MEMBER") {
                const teamId = data?.teamId;
                if (o === "JOINED") toast.success("팀에 가입되었습니다!");
                if (o === "ALREADY_MEMBER") toast.info("이미 팀 멤버입니다.");
                navigate(teamId ? `/teams/${teamId}` : "/teams", { replace: true });
                return;
            }

            // 실패 계열 (모두 200이지만 outcome으로 구분)
            if (o === "TEAM_FULL") {
                toast.error("팀 인원이 가득찼습니다.");
            } else if (o === "TEAM_LOCKED") {
                toast.error("팀이 잠겨있습니다.");
            } else if (o === "TEAM_NOT_FOUND") {
                toast.error("초대받은 팀이 존재하지 않습니다.");
            } else if (o === "INVITE_INVALID") {
                toast.error("유효하지 않은 초대 링크입니다.");
            } else if (o === "UNAUTHORIZED") {
                toast.error("로그인이 필요합니다. 다시 로그인해 주세요.");
                const next = encodeURIComponent(`/invite?token=${inviteToken}`);
                navigate(`/login?next=${next}`, { replace: true });
                return;
            } else {
                toast.error("초대 처리 중 알 수 없는 오류가 발생했습니다.");
            }

            navigate("/", { replace: true });
            } catch (err) {
            // 네트워크/타임아웃 등 진짜 예외만 여기로
            console.error("초대 수락 요청 실패:", err);
            toast.error("네트워크 오류가 발생했습니다.");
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
