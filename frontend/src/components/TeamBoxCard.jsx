import { useNavigate } from "react-router-dom";

/**
 * 팀 미니 카드 (200×200)
 * @param {Object}   props
 * @param {Object}   props.team           팀 전체 객체
 * @param {Function} [props.onCardClick]  클릭 시 실행할 콜백(선택)
 */
const TeamBox = ({ team, onCardClick }) => {
  const navigate = useNavigate();

  /* 필요한 필드만 구조분해 */
  const {
    teamId,
    profileImage,          // ← API 필드명에 맞게
    name,
    category,              // ex) "sports"
  } = team;

  /* 클릭 동작 결정 */
  const handleClick = () =>
    onCardClick ? onCardClick(team) : navigate(`/teams/${teamId}`);

  return (
    <div
      onClick={handleClick}
      className="flex flex-col items-center justify-center
                 w-[200px] h-[200px] bg-white border border-teamColor
                 rounded-3xl shadow-lg cursor-pointer"
    >
      <img
        src={profileImage}
        // alt="team"
        className="w-[130px] h-[130px] object-cover rounded-full"
      />
      <p className="mt-2 text-sm font-medium">{name}</p>
      <p className="text-xs text-gray-600">#{category}</p>
    </div>
  );
};

export default TeamBox;
