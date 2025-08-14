import { useNavigate } from "react-router-dom";
import enterIcon from "@/assets/icon/enter_icon.svg";
import crownIcon from "@/assets/icon/crown_icon.png";

const TeamBoxCard = ({ team, isSelected, visible = true, onCardClick, isLeader = false }) => {
  const navigate = useNavigate();

  const { teamId, profileImage, name, category } = team;

  const handleClick = () =>
    onCardClick ? onCardClick(team) : navigate(`/teams/${teamId}`);

  const goDetail = (e) => {
    e.stopPropagation();
    navigate(`/teams/${teamId}`);
  };

  const normalized = (category || "").replaceAll("-", "_").toUpperCase();

  // 뱃지 스타일 매핑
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

  return (
    <div
      onClick={handleClick}
      className={`flex flex-col items-center justify-center w-[198px] h-[250px] bg-white cursor-pointer rounded-xl
                  my-1 will-change-transform
                  transition-[box-shadow,opacity] duration-300 ease-out
                  ${
                    isSelected
                      ? "ring-2 ring-teamColor shadow-lg"
                      : "hover:ring-1 hover:ring-gray-300"
                  }`}
      style={{
        transform: `translateY(${isSelected ? -4 : 0}px) scale(1)`, // ✅ 확대 금지
        opacity: visible ? 1 : 0,
      }}
    >
      <div className="relative">
        <img
          src={profileImage}
          alt="team"
          className="w-[180px] h-[180px] object-cover border border-gray rounded-lg transition-transform duration-300 ease-out"
          style={{ transform: "scale(1)" }} // 확대 금지
        />

        {/* 팀장 뱃지 (좌상단 오버레이) */}
        {isLeader && (
          <img
            src={crownIcon}
            alt="팀장"
            title="팀장"
            className="absolute -top-3 -left-1 w-7 h-7 drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)] select-none pointer-events-none"
          />
        )}

        <button
          onClick={goDetail}
          className="absolute top-2 right-2 p-1 rounded-full bg-black/40 hover:bg-black/75 transition-colors"
          aria-label="팀 상세 페이지로 이동"
        >
          <img
            src={enterIcon}
            alt="팀 상세 페이지로 이동"
            className="w-5 h-5 object-contain"
          />
        </button>
      </div>

      <p className="mt-2 text-sm font-semibold">{name}</p>
      <span
        className={`mt-1 px-2 py-0.5 text-xs rounded-full ${
          categoryStyle[normalized] || "bg-gray-100 text-gray-700"
        }`}
      >
        #{categoryLabel[normalized] || category}
      </span>
    </div>
  );
};

export default TeamBoxCard;
