import TeamList from "../components/TeamList";
import axios from "axios";

// Mount될 때 사용자 정보와 사용자의 팀 목록을 가져오기 위한 요청을 보낼 useEffect 함수 import
// 서버로부터 받아온 데이터를 저장할 useState 함수 선언
import { useState, useEffect } from "react";

const Test2 = function () {
  const [userData, setUserData] = useState(null);
  const [userTeam, setUserTeam] = useState(null);

  useEffect(() => {
    const userId = localStorage.getItem("userId");

    // User 정보 요청
    axios({
      method: "GET",
      url: `users/${userId}`,
    })
      .then((res) => {
        console.log("사용자 정보 : ", res.data);
        setUserData(res.data);
      })
      .catch((err) => {
        console.error("에러 발생 : ", err);
      });

    // User의 Team 정보 요청
    axios({
      method: "GET",
      url: `/users/${userId}/teams`,
    })
      .then((res) => {
        console.log("팀 정보 : ", res.data);
        setUserTeam(res.data);
      })
      .catch((err) => {
        console.error("에러 발생", err);
      });
  }, []);

  return (
    <div className="flex justify-center gap-[80px] mt-[50px]">
      <div className="flex justify-center border-2 border-teamColor bg-white rounded-3xl w-[200px] h-[400px] shadow-xl">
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
            <p> 27세</p>
          </div>
        </div>
      </div>
      <div className="border-2 border-teamColor bg-white rounded-3xl w-[800px] h-[670px] flex flex-col items-center shadow-xl">
        <div className="border-2 border-teamColor bg-white rounded-full w-[300px] h-[40px] shadow-lg mt-8 mb-4">
          <p className="font-black text-xl text-center">내팀</p>
        </div>
        <TeamList
          teamImage="https://encrypted-tbn2.gstatic.com/images?q=tbn:ANd9GcRYWqi1MHeelUAeLAUISk-BlFhawx70r8e2oe0Od75Q74W8neh0vrI-IMEbxMoWoIwWFSGXr6PGHJaS3UA-yja18xskrz2DZxYn7xrghPwcfw"
          teamName="세계일주"
          teamTag="취미"
          teamLeader="신승민"
          teamDescription="세계여행가실분?"
          width="w-[700px]"
          height="h-[100px]"
          imageStyle="rounded-full w-[80px] h-[80px]"
        />
        <TeamList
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
