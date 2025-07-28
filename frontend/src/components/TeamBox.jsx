import Container_ from "postcss/lib/container";

const TeamBox = function ({ teamImage = "", teamName = "", teamTag = "" }) {
  return (
    <div className="flex flex-col justify-center items-center border border-teamColor bg-white rounded-3xl w-[200px] h-[200px]">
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
