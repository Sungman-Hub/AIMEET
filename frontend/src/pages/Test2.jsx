// import { Button } from "@/components/Button";
// import { useParams, useNavigate } from "react-router-dom";
// import axios from "@/apis/axiosInstance";

// const LeaveTeam = function ({ teamMembers }) {
//   const { teamId } = useParams();
//   const userId = localStorage.getItem("userId");

//   const raw = localStorage.getItem(`myTeams:${userId}`);
//   const parsed = raw ? JSON.parse(raw) : null;
//   const myTeams = Array.isArray(parsed?.teams) ? parsed.teams : [];
//   const isLeader = myTeams.filter((team) => team.teamId === Number(teamId))[0]
//     .isLeader;

//   const navigate = useNavigate();

//   const leaveTeam = function () {
//     if (isLeader) {
//         alert("관리자는 팀을 탈퇴 할 수 없습니다.");
//     } else {
//       axios({
//         method: "DELETE",
//         url: `/teams/${teamId}/team-members`,
//       })
//         .then(() => {
//           console.log(`${teamId} 팀 탈퇴 성공!`);
//           navigate("/teams");
//         })
//         .catch((err) => console.log("에러 발생", err));
//     }
//   };
//   return (
//     <Button size="sm" variant="lavender" onClick={leaveTeam}>
//       팀 탈퇴
//     </Button>
//   );
// };

// export default LeaveTeam;

// 팀 삭제

import { Button } from "@/components/Button";
import { useParams, useNavigate } from "react-router-dom";
import axios from "@/apis/axiosInstance";

const DeleteTeam = function () {
  const { teamId } = useParams();
  const userId = localStorage.getItem("userId");

  const raw = localStorage.getItem(`myTeams:${userId}`);
  const parsed = raw ? JSON.parse(raw) : null;
  const myTeams = Array.isArray(parsed?.teams) ? parsed.teams : [];
  const isLeader = myTeams.filter((team) => team.teamId === Number(teamId))[0]
    .isLeader;

  const navigate = useNavigate();
  // 팀 삭제
  const deleteTeam = function () {
    if (isLeader) {
      if (teamMembers.length == 0) {
        axios({
          method: "DELETE",
          url: `teams/${teamId}`,
        })
          .then(() => {
            console.log("팀 삭제 완료");
            navigate("/teams");
          })
          .catch((err) => {
            console.log("에러발생", err);
          });
      } else {
        alert("팀원이 있으면 관리자는 팀 탈퇴를 할 수 없습니다.");
      }
    } else {
      alert("관리자만이 팀을 삭제 할 수 있습니다.");
    }
  };
  return (
    <Button size="sm" variant="lavender" onClick={deleteTeam}>
      팀 삭제
    </Button>
  );
};

export default DeleteTeam;
