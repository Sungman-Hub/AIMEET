import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "@/apis/axiosInstance.js";
import { Button } from "@/components/Button";
import TextField from "@/components/TextField";
import TextArea from "@/components/TextArea";
import Select from "@/components/Select";
import MemberCard from "@/components/MemberCard";
// LeaveTeam Button import
import LeaveTeam from "@/pages/Test2";

const TeamManager = function () {
  const navigate = useNavigate();
  const { teamId } = useParams();

  const teamLeaderId = localStorage.getItem("leaderId");
  const myId = Number(localStorage.getItem("userId"));
  const [teamData, setTeamData] = useState(null);
  const [teamMember, setTeamMember] = useState(null);
  const [memberRequest, setMemberRequest] = useState(null);
  const [isEditing, setIsEditing] = useState(false);

  const [form, setForm] = useState({
    name: "",
    category: "",
    description: "",
    maxMembers: "",
    profileImage: null,
    previewImage: "",
  });

  const [member, setMember] = useState(false);

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      handleChange("profileImage", file);
      handleChange("previewImage", URL.createObjectURL(file));
    }
  };

  const handleSubmit = async () => {
    try {
      const team = {
        name: form.name,
        category: form.category,
        description: form.description,
        maxMembers: Number(form.maxMembers),
        leader_id: teamData.leaderId,
        adminLocked: true,
      };

      const fd = new FormData();
      fd.append(
        "team",
        new Blob([JSON.stringify(team)], { type: "application/json" })
      );
      if (form.profileImage) {
        fd.append("teamImage", form.profileImage);
      }

      await axios.patch(`/teams/${teamId}`, fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      alert("팀 정보가 수정되었습니다.");
      setIsEditing(false);
      getTeamData();
    } catch (err) {
      console.error("수정 오류:", err);
      alert("수정 실패");
    }
  };

  const handleCancel = () => {
    setIsEditing(false);
    setForm({
      name: teamData.name,
      category: teamData.category,
      description: teamData.description,
      maxMembers: teamData.maxMembers,
      profileImage: null,
      previewImage: teamData.profileImage,
    });
  };

  const getTeamData = () => {
    axios
      .get(`/teams/${teamId}`)
      .then((res) => {
        setTeamData(res.data);
        setForm({
          name: res.data.name,
          category: res.data.category,
          description: res.data.description,
          maxMembers: res.data.maxMembers,
          profileImage: null,
          previewImage: res.data.profileImage,
        });
      })
      .catch((err) => console.log("에러 발생", err));
  };

  const getTeamMember = async () => {
    axios
      .get(`/team-members/${teamId}`)
      .then((res) => {
        const memberList = res.data;
        const filteredMember = memberList.filter(
          (prev) => prev.userId !== myId
        );
        setTeamMember(filteredMember);
      })
      .catch((err) => console.log("에러 발생", err));
  };

  const getMemberRequest = () => {
    axios
      .get(`/team-members/${teamId}/member-requests`)
      .then((res) => setMemberRequest(res.data))
      .catch((err) => console.log("에러 발생", err));
  };

  const handleKick = (kickedId) => {
    axios
      .delete(`/team-members/${kickedId}`)
      .then(() => {
        setTeamMember((prev) =>
          prev.filter((m) => m.teamMemberId !== kickedId)
        );
      })
      .catch((err) => console.log("에러 발생", err));
  };

  const acceptRequest = (teamMemberId) => {
    axios
      .patch(`/team-members/${teamMemberId}`)
      .then((res) => {
        setMemberRequest((prev) =>
          prev.filter((m) => m.teamMemberId !== teamMemberId)
        );
        setTeamMember((prev) => [...prev, res.data]);
      })
      .catch((err) => console.log("에러 발생", err));
  };

  const refuseRequest = (teamMemberId) => {
    axios
      .delete(`/team-members/${teamMemberId}`)
      .then(() => {
        setMemberRequest((prev) =>
          prev.filter((m) => m.teamMemberId !== teamMemberId)
        );
      })
      .catch((err) => console.log("에러 발생", err));
  };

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
      const isLeader = myTeams.some(
        (team) => team.teamId === Number(teamId) && team.isLeader === 1
      );

      if (!isLeader) {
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

  if (!teamData || !teamMember || !memberRequest) {
    return <div className="text-center mt-20">로딩 중...</div>;
  }

  return (
    <div className="flex gap-8 mt-10 justify-center">
      <LeaveTeam teamMembers={teamMember} />
      {/* 왼쪽: 팀 정보 카드 */}
      <div className="relative w-[500px] min-h-[650px] border-2 border-teamColor rounded-3xl bg-white px-8 py-6">
        <div className="flex flex-col gap-6">
          <div className="flex gap-6 items-start">
            {/* 이미지 영역 */}
            {isEditing ? (
              <label
                htmlFor="file-upload"
                className="block w-[130px] h-[130px] border border-gray-300 rounded cursor-pointer overflow-hidden group relative"
              >
                {!form.previewImage && (
                  <div className="flex items-center justify-center w-full h-full text-sm text-gray-400 group-hover:text-teamColor">
                    이미지 업로드
                  </div>
                )}
                {form.previewImage && (
                  <img
                    src={form.previewImage}
                    alt="팀 이미지"
                    className="w-full h-full object-cover"
                  />
                )}
                <input
                  id="file-upload"
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            ) : (
              <img
                src={form.previewImage}
                alt="팀 이미지"
                className="w-[130px] h-[130px] rounded object-cover border border-gray-300"
              />
            )}

            {/* 우측 정보 영역 */}
            <div className="flex flex-col gap-4 flex-1">
              {isEditing ? (
                <TextField
                  value={form.name}
                  onChange={(e) => handleChange("name", e.target.value)}
                  placeholder="팀 이름"
                  className="w-full"
                />
              ) : (
                <p className="text-2xl font-bold">{teamData.name}</p>
              )}

              {isEditing ? (
                <Select
                  value={form.category}
                  onValueChange={(v) => handleChange("category", v)}
                  placeholder="카테고리를 선택하세요"
                  options={[
                    { value: "SELF-DEV", label: "자기계발" },
                    { value: "HOBBY", label: "취미" },
                    { value: "BUSINESS", label: "비즈니스" },
                    { value: "SOCIAL", label: "사교모임" },
                  ]}
                  className="w-full"
                />
              ) : (
                <span className="px-3 py-1 text-sm rounded-full bg-orange-500 text-white w-fit">
                  #{teamData.category}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* 팀 설명 */}
        <div className="mt-10">
          <p className="font-black text-xl">팀 설명</p>
          {isEditing ? (
            <TextArea
              value={form.description}
              onChange={(e) => handleChange("description", e.target.value)}
              className="mt-2 text-lg resize-none"
            />
          ) : (
            <p className="mt-2 text-lg">{teamData.description}</p>
          )}
        </div>

        {/* 관리자 */}
        <div className="mt-8">
          <p className="font-black text-xl">관리자</p>
          <p className="mt-2 text-lg">{teamData.leaderNickname}</p>
        </div>

        {/* 인원 + 마감 */}
        <div className="flex justify-between mt-8">
          <div>
            <p className="font-black text-xl">인원</p>
            {isEditing ? (
              <TextField
                type="number"
                value={form.maxMembers}
                onChange={(e) => handleChange("maxMembers", e.target.value)}
                className="mt-2 text-lg w-[200px]"
              />
            ) : (
              <p className="mt-2 text-lg">
                {teamData.currentMembers}명 (최대 {teamData.maxMembers}명)
              </p>
            )}
          </div>
          <div>
            <p className="font-black text-xl">마감 여부</p>
            <p className="mt-2 text-lg">모집 중 or 모집 마감</p>
          </div>
        </div>

        {/* 하단 버튼 */}
        <div className="absolute right-8 bottom-8 flex gap-3">
          {isEditing ? (
            <>
              <Button
                size="sm"
                variant="lavender"
                className="h-[36px] text-lg"
                onClick={handleSubmit}
              >
                수정 완료
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="h-[36px] text-lg"
                onClick={handleCancel}
              >
                취소
              </Button>
            </>
          ) : (
            <Button
              size="sm"
              variant="lavender"
              className="h-[36px] text-lg"
              onClick={() => setIsEditing(true)}
            >
              팀 정보 수정
            </Button>
          )}
        </div>
      </div>

      {/* 오른쪽: 멤버/요청 카드 */}
      <div className="flex flex-col items-center w-[500px] min-h-[650px] border-2 border-teamColor rounded-3xl bg-white px-6 py-6 overflow-y-auto">
        <div className="flex items-center justify-center mb-4 rounded-full border-2 border-teamColor w-[60%] h-[40px]">
          <p
            className={`cursor-pointer w-1/2 text-center ${
              !member ? "font-bold" : ""
            }`}
            onClick={() => setMember(false)}
          >
            요청
          </p>
          <p
            className={`cursor-pointer w-1/2 text-center ${
              member ? "font-bold" : ""
            }`}
            onClick={() => setMember(true)}
          >
            멤버
          </p>
        </div>
        <div className="w-full flex flex-col gap-2 overflow-y-auto">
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
    </div>
  );
};

export default TeamManager;
