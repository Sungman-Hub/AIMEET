import { useNavigate } from "react-router-dom";

const TeamListCard = ({ team, onCardClick }) => {
  const navigate = useNavigate();

  const {
    teamId,
    profileImage,
    name,
    category,
    leaderNickname,
    description,
    maxMembers,
    currentMembers,
    createdAt,
  } = team;

  // 클릭 핸들러: prop 이 있으면 호출, 없으면 navigate
  const handleClick = () =>
    onCardClick ? onCardClick(team) : navigate(`/teams/${teamId}`);

  return (
    <div
      onClick={handleClick}
      className="flex items-center w-[700px] border bg-white border-teamColor rounded-3xl shadow-lg m-2 cursor-pointer"
    >
      <img
        src={profileImage}
        alt="team"
        className="w-[100px] h-[100px] object-cover rounded-full my-4 ml-6 mr-8 shrink-0"
      />

      <div className="flex flex-col flex-1 gap-1">
        <div className="flex items-center gap-3">
          <span className="px-3 py-0.5 bg-orange-500 text-white text-sm rounded-full">
            #{category}
          </span>
          <span className="text-sm text-gray-700">{leaderNickname}</span>
          <p className="text-xs text-gray-500 ml-auto mr-4">
            생성일 : {new Intl.DateTimeFormat("ko-KR", {
              dateStyle: "medium",       // 날짜만 출력
              timeZone: "Asia/Seoul",    // 한국 시간 기준
            }).format(new Date(createdAt))}
          </p>
        </div>

        <p className="text-xl font-semibold">{name}</p>
        <p className="text-sm text-gray-600 line-clamp-2 pr-10">{description}</p>
        <p className="text-xs ml-auto mr-4">
          {currentMembers}/{maxMembers}
        </p>
      </div>
    </div>
  );
};

export default TeamListCard;
