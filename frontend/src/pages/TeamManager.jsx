import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "@/apis/axiosInstance.js";
import logo from "@/assets/icon/logo.svg";

const TeamManager = function () {
  const navigate = useNavigate();
  const { teamId } = useParams();
  const { teamData, setTeamData } = useState(null);
  const { memberRequest, setMemberRequest } = useState(null);
  // mounted 되었을 때 해당 팀의 관리자인지 아닌지 확인하기 위한 useEffect
  useEffect(() => {
    const teamLeaderId = localStorage.getItem("leaderId"); //localStorage에 뭐라고 저장되어 있는지 확인해야함
    const userId = localStorage.getItem("userId");
    if (!userId || teamLeaderId !== userId) {
      alert("관리자가 아닙니다.");
      navigate("/teams");
    } else {
      axios({
        method: "GET",
        url: `/team-members/${teamId}/member-requests`,
      })
        .then((res) => {
          console.log(res.data);
          setMemberRequest(res.data);
        })
        .catch((err) => console.log("에러 발생 ", err));

      axios({
        method: "GET",
        url: `/teams/${teamId}`,
      })
        .then((res) => {
          console.log(res.data);
          setTeamData(res.data);
        })
        .catch((err) => console.log("에러 발생", err));
    }
  }, []);
  return (
    <div className="flex gap-[4%] mt-[30px] justify-center">
      <div className="w-[38%] h-[650px] border-2 border-teamColor rounded-3xl bg-white">
        <div className="flex gap-6 relative">
          <img
            src={logo}
            alt=""
            className="absolute left-8 top-8 rounded-full w-[130px] h-[130px]"
          />
          <div className="flex flex-col">
            <p>{teamData.name}</p>
            <p>{teamData.description}</p>
          </div>
        </div>
      </div>
      <div className="w-[38%] h-[650px] border-2 border-teamColor rounded-3xl bg-white">
        <p>1</p>
      </div>
    </div>
  );
};
export default TeamManager;
