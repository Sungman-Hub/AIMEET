import TeamList from "../components/TeamList";
import axios from "@/apis/axiosInstance";

// Mount될 때 사용자 정보와 사용자의 팀 목록을 가져오기 위한 요청을 보낼 useEffect 함수 import
// 서버로부터 받아온 데이터를 저장할 useState 함수 선언
import { useState, useEffect } from "react";

const MyPage = function () {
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
            src={userData.profileImage}
            alt="프로필 사진"
            className="rounded-full w-[125px] h-[125px] m-4"
          />
          <div className="flex flex-col gap-4">
            <p className="font-bold mt-4">{userData.nickname}</p>

            <p>{userData.email}</p>
            <p> OO년 가입</p>
            <p>{userData.gender === "FEMALE" ? "여성" : "남성"}</p>
            <p> 27세</p>
          </div>
        </div>
      </div>
      <div className="border-2 border-teamColor bg-white rounded-3xl w-[800px] h-[670px] flex flex-col items-center shadow-xl">
        <div className="border-2 border-teamColor bg-white rounded-full w-[300px] h-[40px] shadow-lg mt-8 mb-4">
          <p className="font-black text-xl text-center">내팀</p>
        </div>
        {userTeam.map((team) => (
          <TeamList
            key={team.teamId}
            teamImage={team.profileImage}
            teamNAme={team.name}
            teamTag={team.category}
            teamLeader={team.leaderNickname}
            teamDescription={team.description}
            width="w-[700px]"
            height="h-[100px]"
            imageStyle="rounded-full w-[80px] h-[80px]"
          />
        ))}
      </div>
    </div>
  );
};

export default MyPage;
