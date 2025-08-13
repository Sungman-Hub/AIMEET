import Modal from "@/components/Modal";
import { Button } from "@/components/Button";
import axios from "@/apis/axiosInstance";
import defaultProfile from "@/assets/icon/logo_purple.svg";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ensureMyTeams,
  loadMyTeams,
  upsertTeamState,
} from "@/utils/myTeamsStore";

const TeamInfoModal = ({ open, onClose, team, onRequireLogin }) => {
  const shouldOpen = open && !!team;
  const userId = Number(localStorage.getItem("userId"));

  // ✅ Hook은 항상 호출
  const [myTeams, setMyTeams] = useState(
    () => loadMyTeams(userId)?.teams || []
  );
  useEffect(() => {
    if (!userId) return;
    ensureMyTeams(userId)
      .then(setMyTeams)
      .catch(() => {});
  }, [userId, open]);

  // ✅ useMemo도 조건 없이 호출 (team이 없어도 안전하게 동작하도록 처리)
  const curTeamId = Number(team?.teamId ?? team?.id ?? team?.team_id);
  const myState = useMemo(() => {
    if (!curTeamId) return undefined;
    const item = myTeams?.find(
      (t) => Number(t.teamId ?? t.id ?? t.team_id) === curTeamId
    );
    const s = item?.status;
    return typeof s === "string" ? s.toUpperCase() : s; // 'joined' -> 'JOINED'
  }, [myTeams, curTeamId]);

  const isJoined = myState === "ACCEPTED";
  const isPending = myState === "PENDING";
  const disabled = isJoined
    ? false
    : isPending
    ? true
    : team.locked
    ? true
    : false;

  const navigate = useNavigate();

  // ⛔ 여기서 반환
  if (!shouldOpen) return null;

  // 이제 안전하게 구조분해
  const { teamId, profileImage, name, leaderNickname, category, description } =
    team;

  const handleJoin = async (event) => {
    // 로그인 가드
    if (!userId) {
      onRequireLogin?.(); // 부모(TeamList)에서 로그인 모달 띄우기
      return;
    }

    if (event.target.title === "이동하기") {
      navigate(`/teams/${curTeamId}`);
      return;
    }
    try {
      await axios.post("/team-members", { teamId });
      upsertTeamState(userId, Number(teamId), "PENDING"); // 로컬 캐시 즉시 반영
      setMyTeams(loadMyTeams(userId)?.teams || []);
      onClose?.();
    } catch (e) {
      if (e?.response?.status === 409 || e?.response?.status === 400) {
        upsertTeamState(userId, Number(teamId), "PENDING");
        setMyTeams(loadMyTeams(userId)?.teams || []);
      }
      console.error(e);
      alert("요청 중 오류가 발생했습니다.");
    }
  };

  const categoryStyle = {
    BUSINESS: "bg-indigo-100 text-indigo-700",
    HOBBY: "bg-green-100 text-green-700",
    SOCIAL: "bg-yellow-100 text-yellow-700",
    SELF_DEV: "bg-pink-100 text-pink-700",
  };

  const categoryLabel = {
    BUSINESS: "비즈니스",
    HOBBY: "취미",
    SOCIAL: "소셜",
    SELF_DEV: "자기개발",
  };
  const normalized = (category || "").replaceAll("-", "_").toUpperCase();
  const style = categoryStyle[normalized] ?? "bg-gray-100 text-gray-700";

  return (
    <Modal onClose={onClose} zClass="z-[1100]">
      {/* 상단 */}
      <div className="flex gap-8">
        <img
          src={profileImage || defaultProfile}
          onError={(e) => {
            e.currentTarget.src = defaultProfile;
          }}
          className="w-[160px] h-[160px] object-cover rounded-md"
        />
        <div className="flex flex-col gap-4 flex-1">
          <div>
            <p className="text-sm text-gray-500">팀명</p>
            <p className="text-lg font-semibold">{name}</p>
          </div>
          <div>
            <p className="text-sm text-gray-500">팀장</p>
            <p className="text-base">{leaderNickname}</p>
          </div>
          <div>
            <p className="text-sm text-gray-500">소개</p>
            <p className="text-base whitespace-pre-line break-all">
              {description}
            </p>
          </div>
        </div>
      </div>

      <div className="mt-8">
        <p className="mb-2 text-sm font-medium text-gray-600">카테고리</p>
        <span className={`px-3 py-1 rounded-full text-sm ${style}`}>
          #{categoryLabel[normalized] ?? "카테고리"}
        </span>
      </div>

      {/* 하단 버튼 */}
      <div className="flex justify-end mt-10">
        <Button
          variant={disabled ? "gray" : "lavender"} // ✅ 요청: 비활성화면 gray
          className="w-32"
          onClick={handleJoin}
          disabled={disabled}
          title={
            isJoined
              ? "이동하기"
              : isPending
              ? "가입 승인 대기 중"
              : team.locked
              ? "잠김"
              : undefined
          }
        >
          {isJoined
            ? "이동하기"
            : isPending
            ? "승인 대기"
            : team.locked
            ? "잠김"
            : "참여 요청"}
        </Button>
      </div>
    </Modal>
  );
};

export default TeamInfoModal;
