import TeamListCard from "../components/TeamListCard";
import axios from "@/apis/axiosInstance";
import { Button } from "../components/Button";
import defaultProfile from "@/assets/icon/logo_purple.svg";

// Mount될 때 사용자 정보와 사용자의 팀 목록을 가져오기 위한 요청을 보낼 useEffect 함수 import
// 서버로부터 받아온 데이터를 저장할 useState 함수 선언
import { useState, useEffect } from "react";

const MyPage = function () {
  const [userData, setUserData] = useState(null);
  const [userTeam, setUserTeam] = useState(null);
  const curYear = new Date().getFullYear();

  useEffect(() => {
    const userId = localStorage.getItem("userId");

    // 로그인 안되어있으면 알림 창 띄우기
    if (!userId) {
      alert("로그인이 필요한 서비스 입니다.");
    }
    // User 정보 요청
    axios({
      method: "GET",
      url: `/users/${userId}`,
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

  const changeUserData = function () {
    console.log("회원정보 수정");
  };

  if (!userData || !userTeam) {
    return <div className="text-center mt-20">로딩 중...</div>;
  }

  return (
    <div className="flex justify-center gap-[80px] mt-[30px]">
      <div className="flex justify-center border-2 border-teamColor bg-white rounded-3xl w-[225px] h-[440px] shadow-xl">
        <div className="">
          <img
            src={userData.profileImage || defaultProfile}
            alt="프로필 사진"
            onError={(e) => {
              e.currentTarget.src = defaultProfile;
            }}
            className="rounded-full w-[125px] h-[125px] m-4"
          />
          <div className="flex flex-col gap-4">
            <p className="font-bold mt-4">{userData.nickname}</p>
            <p>{userData.email}</p>

            {/* 서버에서 가입 날짜를 보내줘야함 */}
            <p> OO년 가입</p>
            <p>{userData.gender === "FEMALE" ? "여성" : "남성"}</p>
            <p> {curYear - userData.birth.slice(0, 4) + 1}세</p>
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
      <div className="border-2 border-teamColor bg-white rounded-3xl w-[850px] h-[800px] flex flex-col items-center shadow-xl min-h-0">
        <div className="flex items-center justify-center border-2 border-teamColor bg-white rounded-full w-[300px] h-[40px] shadow-lg mt-8 mb-4">
          <p className="font-black text-xl">내팀</p>
        </div>

        {/* 여기만 스크롤 */}
        <div className="w-full flex-1 overflow-y-auto min-h-0 px-4 pb-6">
          <div className="flex flex-col items-center gap-4">
            {userTeam.map((team) => (
              <TeamListCard key={team.teamId} team={team} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default MyPage;
