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
            setPhase("done");
            const teamId = data?.teamId;
            navigate(teamId ? `/teams/${teamId}` : "/teams", { replace: true });
        } catch (err) {
            setPhase("error");

            console.log("▶ axios error:", err);
            console.log("▶ status:", err?.response?.status);
            console.log("▶ headers:", err?.response?.headers);
            console.log("▶ data(raw):", err?.response?.data);

            // 혹시 바디가 문자열(HTML/텍스트)인 경우 대비
            if (typeof err?.response?.data === "string") {
                console.log("▶ data(text):", err.response.data);
            }

            // axios 표준 에러 JSON
            if (typeof err?.toJSON === "function") {
                console.log("▶ err.toJSON():", err.toJSON());
            }

            // 스프링의 ResponseStatusException → ProblemDetail 형식:
            // { type, title, status, detail, instance }
            const status = err?.response?.status;
            
            // 서버에서 reason을 detail에 담아 보냄: "TEAM_FULL" | "TEAM_LOCKED" | ...
            // 일부 환경에서 ProblemDetail의 'detail'이 빠질 수 있어 title도 확인
            const pd = err?.response?.data;
            const reason =
                pd?.detail ||
                pd?.code ||
                (pd?.title === "Locked" ? "TEAM_LOCKED" : ""); // 🔁 title 보조 매칭

            // 에러별 사용자 메시지
            if (status === 409 || reason === "TEAM_FULL") {
            toast.error("팀 인원이 가득찼습니다.");
            } else if (status === 423 || reason === "TEAM_LOCKED") {
            toast.error("팀이 잠겨있습니다.");
            } else if (status === 404 || reason === "TEAM_NOT_FOUND") {
            toast.error("초대받은 팀이 존재하지 않습니다.");
            } else if (status === 400 || reason === "INVITE_INVALID") {
            toast.error("유효하지 않은 초대 링크입니다.");
            } else if (status === 401) {
            // 예상치 못한 인증 만료 등
            toast.error("로그인이 필요합니다. 다시 로그인해 주세요.");
            const next = encodeURIComponent(`/invite?token=${inviteToken}`);
            navigate(`/login?next=${next}`, { replace: true });
            return;
            } else {
            toast.error("초대 처리 중 오류가 발생했습니다.");
            }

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
