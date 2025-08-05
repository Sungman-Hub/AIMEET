import { Button } from "./Button";

const MemberCard = function ({
  team_meber_id = "",
  userId = "",
  nickname = "",
  gender = "",
  profileImage,
  joinedAt = "",
  handleKick,
}) {
  const date = new Date(joinedAt);
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();

  return (
    <div className="relative flex items-center mt-4 border rounded-3xl border-teamColor w-[90%] h-[80px]">
      <img
        src={profileImage}
        alt=""
        className="rounded-full w-[60px] h-[60px] ml-3"
      />
      <div className="flex flex-col ml-8">
        <p className="font-black">{nickname}</p>
        <p className="text-sm">{gender === "FEMALE" ? "여성" : "남성"}</p>
      </div>
      <p className="absolute top-2 right-2 text-xs text-gray-400">
        가입일 : {year}/{month}/{day}
      </p>
      <Button
        size="xl"
        variant="lavender"
        className="absolute bottom-2 right-2 text-xs w-[50px]"
        onClick={() => handleKick(team_meber_id)}
      >
        내보내기
      </Button>
    </div>
  );
};

export default MemberCard;
