import { useNavigate } from "react-router-dom";

const TeamListCard = function ({
  teamId = "",
  teamImage = "",
  teamName = "",
  teamTag = "",
  teamDescription = "",
  teamLeader = "",
  teamMaxMember = "20",
  teamCurMember = "13",
  teamCreatedAt = "25.07.29",
}) {
  const navigate = useNavigate();
  const goTeamDetail = function () {
    navigate(`/teams/${teamId}/detail`);
  };

  return (
    <div
      onClick={goTeamDetail}
      className="flex items-center w-[700px] border bg-white border-teamColor rounded-3xl shadow-lg m-2 cursor-pointer"
    >
      {/* ▶ 프로필 이미지 */}
      <img
        src={teamImage}
        alt="팀"
        className="w-[100px] h-[100px] object-cover rounded-full my-4 ml-6 mr-8 shrink-0"
      />

      {/* ▶ 가운데 텍스트 영역 */}
      <div className="flex flex-col flex-1 gap-1">
        {/* 1줄: 태그 배지 + 팀장 */}
        <div className="flex items-center gap-3">
          <span className="px-3 py-0.5 bg-orange-500 text-white text-sm rounded-full">
            #{teamTag}
          </span>
          <span className="text-sm text-gray-700">{teamLeader}</span>
          <p className="text-xs text-gray-500 ml-auto mr-4">
            생성일 : {teamCreatedAt}
          </p>
        </div>

        {/* 팀 이름 */}
        <p className="text-xl font-semibold">{teamName}</p>

        {/* 설명 */}
        <p className="text-sm text-gray-600">{teamDescription}</p>
        <p className="text-xs ml-auto mr-4">
          {teamCurMember}/{teamMaxMember}
        </p>
      </div>

      {/* ▶ 오른쪽: 인원 / 날짜  (🔄 날짜를 여기로 이동)
      <div className="flex flex-col items-end gap-1 mr-6 shrink-0">
        <p className="text-xs text-gray-500">생성일 : {teamCreatedAt}</p>
        <p className="text-xs">
          {teamCurMember}/{teamMaxMember}
        </p>
      </div> */}
    </div>
  );
};

export default TeamListCard;
