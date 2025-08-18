import { Button } from "./Button";

const MemberCard = function ({
  teamMemberId = "",
  userId = "",
  nickname = "",
  birth = "",
  gender = "",
  profileImage,
  joinedAt = "",
  message = "",
  handleKick,
  acceptRequest,
  refuseRequest,
}) {
  const date = new Date(joinedAt);
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();

  const birthYear = new Date(birth).getFullYear();
  const currentYear = new Date().getFullYear();

  return (
    <div className="relative flex items-center mt-4 border rounded-3xl border-teamColor w-[90%] h-[80px]">
      <img
        src={profileImage}
        alt=""
        className="rounded-full w-[60px] h-[60px] ml-3"
      />
      <div className="flex flex-col ml-8">
        <div className="flex items-center">
          <p className="font-black">{nickname}</p>
          <p className="text-sm ml-4">{currentYear - birthYear + 1}세</p>
        </div>
        <p className="text-sm">{gender === "FEMALE" ? "여성" : "남성"}</p>
      </div>
      {message === "kick" && (
        <p className="absolute top-2 right-2 text-xs text-gray-400">
          가입일 : {year}/{month}/{day}
        </p>
      )}
      {message === "kick" ? (
        <Button
          size="xl"
          variant="lavender"
          className="absolute bottom-2 right-2 text-xs w-[50px]"
          onClick={() => handleKick(teamMemberId)}
        >
          내보내기
        </Button>
      ) : (
        <Button
          size="xl"
          variant="lavender"
          className="absolute bottom-2 right-2 text-xs w-[50px]"
          onClick={() => acceptRequest(teamMemberId)}
        >
          참여 승인
        </Button>
      )}
    </div>
  );
};

export default MemberCard;
