import { useNavigate } from "react-router-dom";

/**
 * 팀 미니 카드 (200×200)
 * @param {Object}   props
 * @param {Object}   props.team           팀 전체 객체
 * @param {Function} [props.onCardClick]  클릭 시 실행할 콜백(선택)
 */
const TeamBox = ({ team, onCardClick }) => {
  const navigate = useNavigate();

  const {
    teamId,
    profileImage,
    name,
    category, // ex) "sports"
  } = team;

  const handleClick = () =>
    onCardClick ? onCardClick(team) : navigate(`/teams/${teamId}`);

  // 뱃지 스타일 매핑
  const categoryStyle = {
    BUSINESS: "bg-indigo-100 text-indigo-700",
    HOBBY: "bg-green-100 text-green-700",
    SOCIAL: "bg-yellow-100 text-yellow-700",
    SELF_DEV: "bg-pink-100 text-pink-700",
  };

  return (
    <div
      onClick={handleClick}
      className="flex flex-col items-center justify-center w-[200px] h-[250px] bg-white cursor-pointer rounded-xl"
    >
      <img
        src={profileImage}
        alt="team"
        className="w-[180px] h-[180px] object-cover border border-gray rounded-lg"
      />
      <p className="mt-2 text-sm font-semibold">{name}</p>
      <span
        className={`mt-1 px-2 py-0.5 text-xs rounded-full ${
          categoryStyle[category] || "bg-gray-100 text-gray-700"
        }`}
      >
        #{category.toLowerCase()}
      </span>
    </div>
  );
};

export default TeamBox;
