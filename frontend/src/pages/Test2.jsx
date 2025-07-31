import TeamListCard from "../components/TeamListCard";
import { Button } from "../components/Button";

const Test2 = function () {
  const userData = {
    birth: "1999-07-13",
  };
  const currentYear = new Date().getFullYear();

  const changeUserData = function () {
    console.log("회원정보 수정");
  };

  return (
    <div className="flex justify-center gap-[80px] mt-[50px]">
      <div className="flex justify-center border-2 border-teamColor bg-white rounded-3xl w-[225px] h-[440px] shadow-xl">
        <div className="">
          <img
            src="https://encrypted-tbn2.gstatic.com/images?q=tbn:ANd9GcRYWqi1MHeelUAeLAUISk-BlFhawx70r8e2oe0Od75Q74W8neh0vrI-IMEbxMoWoIwWFSGXr6PGHJaS3UA-yja18xskrz2DZxYn7xrghPwcfw"
            alt="프로필 사진"
            className="rounded-full w-[125px] h-[125px] m-4"
          />
          <div className="flex flex-col gap-4">
            <p className="font-bold mt-4">닉네임</p>

            <p> email990@naver.com</p>
            <p> OO년 가입</p>
            <p> 남성</p>
            <p> {currentYear - userData.birth.slice(0, 4) + 1}세</p>
            <Button
              variant="lavender"
              onClick={changeUserData}
              className="text-md"
            >
              회원 정보 수정
            </Button>
          </div>
        </div>
      </div>
      <div className="border-2 border-teamColor bg-white rounded-3xl w-[850px] h-[800px] flex flex-col items-center shadow-xl">
        <div className="flex items-center justify-center border-2 border-teamColor bg-white rounded-full w-[250px] h-[40px] shadow-lg mt-8 mb-4">
          <p className="font-black text-xl">내팀</p>
        </div>
        <TeamListCard
          teamImage="https://encrypted-tbn2.gstatic.com/images?q=tbn:ANd9GcRYWqi1MHeelUAeLAUISk-BlFhawx70r8e2oe0Od75Q74W8neh0vrI-IMEbxMoWoIwWFSGXr6PGHJaS3UA-yja18xskrz2DZxYn7xrghPwcfw"
          teamName="세계일주"
          teamTag="취미"
          teamLeader="신승민"
          teamDescription="세계여행가실분?"
          width="w-[700px]"
          height="h-[100px]"
          imageStyle="rounded-full w-[80px] h-[80px]"
        />
        <TeamListCard
          teamImage="https://encrypted-tbn2.gstatic.com/images?q=tbn:ANd9GcRYWqi1MHeelUAeLAUISk-BlFhawx70r8e2oe0Od75Q74W8neh0vrI-IMEbxMoWoIwWFSGXr6PGHJaS3UA-yja18xskrz2DZxYn7xrghPwcfw"
          teamName="세계일주"
          teamTag="취미"
          teamLeader="신승민"
          teamDescription="세계여행가실분?"
          width="w-[700px]"
          height="h-[100px]"
          imageStyle="rounded-full w-[80px] h-[80px]"
        />
      </div>
    </div>
  );
};

export default Test2;
