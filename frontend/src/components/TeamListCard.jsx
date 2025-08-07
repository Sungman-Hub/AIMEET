import { useNavigate } from "react-router-dom";
import PeopleIcon from "@/assets/icon/people_icon.png";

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
      className="flex items-start w-full bg-white rounded-2xl p-4 m-2 cursor-pointer hover:bg-gray-50 transition-colors border border-gray-100"
    >
      {/* 왼쪽 콘텐츠 영역 */}
      <div className="flex flex-col flex-1 gap-3">
        {/* 팀 이름과 리더 정보 */}
        <div className="flex items-center gap-2">
          <h3 className="text-xl font-bold text-gray-900">{name}</h3>
          <span className="text-sm text-gray-600">- {leaderNickname}</span>
        </div>

        {/* 팀 설명 */}
        <p className="text-sm text-gray-600 line-clamp-2 leading-relaxed">
          {description}
        </p>

        {/* 하단: 생성일과 인원 정보 */}
        <div className="flex items-center justify-between mt-2 text-xs text-gray-500">
          <div className="flex items-center gap-1">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            <span>
              {new Intl.DateTimeFormat("ko-KR", {
                year: "numeric",
                month: "2-digit", 
                day: "2-digit",
                timeZone: "Asia/Seoul",
              }).format(new Date(createdAt))}
            </span>
          </div>
          
          <div className="flex items-center gap-1">
            <img src={PeopleIcon} alt="people" className="w-4 h-4" />
            <span>{currentMembers}/{maxMembers}</span>
          </div>
        </div>
      </div>

      {/* 오른쪽 이미지 영역 */}
      <div className="ml-6 shrink-0">
        <img
          src={profileImage}
          alt="team"
          className="w-[120px] h-[100px] object-cover rounded-xl"
        />
      </div>
    </div>
  );
};

export default TeamListCard;