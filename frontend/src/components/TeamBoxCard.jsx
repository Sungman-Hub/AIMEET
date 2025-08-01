import { useNavigate } from "react-router-dom";

const TeamBox = function ({
  teamId = "",
  teamImage = "",
  teamName = "",
  teamTag = "",
}) {
  const navigate = useNavigate();

  const goTeamDetail = function () {
    navigate(`/teams/${teamId}/detail`);
  };

  return (
    <div
      onClick={goTeamDetail}
      className="flex flex-col justify-center items-center border border-teamColor bg-white rounded-3xl w-[200px] h-[200px] shadow-lg"
    >
      <img
        src={`${teamImage}`}
        alt="팀 이미지"
        className="w-[130px] h-[130px]"
      />
      <p>{teamName} 1</p>
      <p>#{teamTag}</p>
    </div>
  );
};

export default TeamBox;
