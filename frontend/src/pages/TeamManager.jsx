import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "@/apis/axiosInstance.js";
import { Button } from "@/components/Button";
import MemberCard from "@/components/MemberCard";

const TeamManager = function () {
  const navigate = useNavigate();
  const { teamId } = useParams();

  const teamLeaderId = localStorage.getItem("leaderId"); //localStorage에 뭐라고 저장되어 있는지 확인해야함
  const [teamData, setTeamData] = useState(null);
  const [teamMember, setTeamMember] = useState(null);
  const [memberRequest, setMemberRequest] = useState(null);

  const [member, setMember] = useState(false);

  const getTeamMember = function () {
    axios({
      method: "GET",
      url: `/team-members/${teamId}`,
    })
      .then((res) => {
        console.log(res.data);
        setTeamMember(res.data);
      })
      .catch((err) => console.log("에러발생", err));
  };

  const getTeamData = function () {
    axios({
      method: "GET",
      url: `/teams/${teamId}`,
    })
      .then((res) => {
        console.log(res.data);
        setTeamData(res.data);
      })
      .catch((err) => console.log("에러 발생", err));
  };

  const getMemberRequest = function () {
    axios({
      method: "GET",
      url: `/team-members/${teamId}/member-requests`,
    })
      .then((res) => {
        console.log(res.data);
        setMemberRequest(res.data);
      })
      .catch((err) => console.log("에러 발생 ", err));
  };

  // 강퇴하기
  const handleKick = (kickedId) => {
    console.log("함수 실행", kickedId);
    axios({
      method: "DELETE",
      url: `/team-members/${kickedId}`,
    })
      .then(() => {
        setTeamMember((prev) =>
          prev.filter((m) => m.teamMemberId !== kickedId)
        );
      })
      .catch((err) => console.log("에러 발생", err));
  };

  // 참여 승인
  const acceptRequest = function (teamMemberId) {
    axios({
      method: "PATCH",
      url: `/team-members/${teamMemberId}`,
    })
      .then((res) => {
        setMemberRequest((prev) =>
          prev.filter((m) => m.teamMemberId !== teamMemberId)
        );
        setTeamMember((prev) => [...prev, res.data]);
      })
      .catch((err) => console.log("에러발생", err));
  };
  const refuseRequest = function (teamMemberId) {
    console.log("함수 실행", teamMemberId);
    axios({
      method: "DELETE",
      url: `/team-members/${teamMemberId}`,
    })
      .then(() => {
        setMemberRequest((prev) =>
          prev.filter((m) => m.teamMemberId !== teamMemberId)
        );
      })
      .catch((err) => console.log("에러 발생", err));
  };

  // mounted 되었을 때 해당 팀의 관리자인지 아닌지 확인하기 위한 useEffect
  useEffect(() => {
    const userId = localStorage.getItem("userId");
    const myTeamsRaw = localStorage.getItem(`myTeams:${userId}`);

    if (!userId || !myTeamsRaw) {
      alert("로그인이 필요합니다.");
      navigate("/teams");
      return;
    }

    try {
      const myTeams = JSON.parse(myTeamsRaw).teams;
      const isLeaderOfThisTeam = myTeams.some(
        (team) => team.teamId === Number(teamId) && team.isLeader === 1
      );

      if (!isLeaderOfThisTeam) {
        alert("관리자만 접근 가능합니다.");
        navigate("/teams");
      } else {
        getTeamData();
        getTeamMember();
        getMemberRequest();
      }
    } catch (err) {
      console.error("localStorage 파싱 오류:", err);
      alert("잘못된 접근입니다.");
      navigate("/teams");
    }
  }, [navigate, teamId]);

  if (!teamData || !memberRequest || !teamMember) {
    return <div className="text-center mt-20">로딩 중...</div>;
  }

  return (
    <div className="flex gap-[4%] mt-[30px] justify-center">
      <div className="relative w-[38%] h-[650px] border-2 border-teamColor rounded-3xl bg-white">
        <div className="flex flex-wrap items-center">
          <img
            src={teamData.profileImage}
            alt=""
            className="ml-8 mt-8 rounded-full w-[130px] h-[130px]"
          />
          <div className="flex flex-col ml-8 mt-8">
            <p className="font-black text-3xl">{teamData.name}</p>
            <span className="mt-2 px-3 py-0.5 bg-orange-500 text-white text-sm rounded-full">
              #{teamData.category}
            </span>
          </div>
        </div>
        <div className="ml-16 mt-12">
          <p className="font-black mt-8 text-xl">팀 설명</p>
          <p className="mt-2 text-lg">{teamData.description}</p>

          <p className="font-black mt-8 text-xl">관리자</p>
          {/* 관리자 선택 */}
          <p className="mt-2 text-lg">{teamData.leaderNickname}</p>

          <div className="flex mt-8">
            <div className="flex flex-col">
              <p className="font-black text-xl">인원</p>
              <p className="mt-2 text-lg">
                {teamData.currentMembers}명 (최대 {teamData.maxMembers}명)
              </p>
            </div>
            <div className="flex flex-col m-auto">
              <p className="font-black text-xl">마감 여부</p>
              <p className="mt-2 text-lg">모집 중 or 모집 마감</p>
            </div>
          </div>
          <Button
            size="sm"
            variant="lavender"
            className="absolute right-8 bottom-8 h-[30px] text-lg"
            onClick=""
          >
            팀 정보 수정
          </Button>
        </div>
      </div>
      <div className="flex flex-col items-center w-[38%] h-[650px] border-2 border-teamColor rounded-3xl bg-white">
        <div className="flex items-center justify-center mt-4 rounded-full border-2 border-teamColor w-[60%] h-[40px]">
          <p
            className={`cursor-pointer ml-auto mr-[20%] ${member ? "" : "font-bold"
              }`}
            onClick={() => setMember(!member)}
          >
            요청
          </p>
          <p
            className={`cursor-pointer mr-auto ml-[20%] ${member ? "font-bold" : ""
              }`}
            onClick={() => setMember(!member)}
          >
            멤버
          </p>
        </div>
        {member
          ? teamMember
            .filter((m) => m.userId !== Number(teamLeaderId))
            .map((m) => (
              <MemberCard
                key={m.userId}
                teamMemberId={m.teamMemberId}
                userId={m.userId}
                nickname={m.nickname}
                birth={m.birth}
                gender={m.gender}
                profileImage={m.profileImage}
                joinedAt={m.joinedAt}
                message="kick"
                handleKick={handleKick}
              />
            ))
          : memberRequest.map((m) => (
            <MemberCard
              key={m.userId}
              teamMemberId={m.teamMemberId}
              userId={m.userId}
              nickname={m.nickname}
              birth={m.birth}
              gender={m.gender}
              profileImage={m.profileImage}
              message="request"
              acceptRequest={acceptRequest}
              refuseRequest={refuseRequest}
            />
          ))}
      </div>
    </div>
  );
};
export default TeamManager;
