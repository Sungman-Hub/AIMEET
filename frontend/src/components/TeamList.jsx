const TeamList = function ({
  teamImage = "",
  teamName = "",
  teamTag = "",
  teamDescription = "",
  teamLeader = "",
}) {
  return (
    <div className="flex items-center w-[900px] h-[150px] border border-teamColor rounded-xl bg-white my-4 shadow-lg">
      <img
        src={`${teamImage}`}
        alt="팀 이미지"
        className="w-[100px] h-[100px] mx-4"
      />
      <div className="flex-col">
        <p>
          {teamName}세계여행&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;#{teamTag}취미
        </p>
        <p>{teamLeader}신승민</p>
        <p>{teamDescription}세계여행 다니실분?</p>
      </div>
    </div>
  );
};

export default TeamList;
