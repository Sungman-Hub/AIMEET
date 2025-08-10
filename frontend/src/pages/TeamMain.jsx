import React, { useState, useEffect } from "react";
import axios from "@/apis/axiosInstance";
import Header from "@/components/Header";
// import MeetingCalendar from "@/components/Calender";
import { Button } from "@/components/Button";
import MeetingList from "@/components/MeetingList";
import { useParams, useNavigate } from "react-router-dom";
//
import MeetingCalendar from "./SSMCalendar";

const tabs = [
  { key: "schedule", label: "일정" },
  { key: "minutes", label: "회의록" },
  { key: "members", label: "멤버" },
];

export default function TeamSchedulePage() {
  const [activeTab, setActiveTab] = useState("schedule");
  const [meetings, setMeetings] = useState([]);
  const { teamId } = useParams();
  const navigate = useNavigate();
  const userId = localStorage.getItem("userId");

  const [teamData, setTeamData] = useState(null);
  const [teamMembers, setTeamMembers] = useState([]);

  const isLeader = (() => {
    const raw = localStorage.getItem(`myTeams:${userId}`);
    if (!raw) return false;

    try {
      const { teams } = JSON.parse(raw);
      return teams.some((t) => t.teamId === Number(teamId) && t.isLeader === 1);
    } catch {
      return false;
    }
  })();

  // 1) fetchMeetings 함수 정의
  const fetchMeetings = () => {
    // const teamId = Number(localStorage.getItem('teamId'));
    if (!teamId) return;

    axios
      .get(`/teams/${teamId}/meetings`)
      .then((res) => {
        const data = res.data;
        console.log(res.data);
        // calendar 컴포넌트에서 사용하는 형태 유지(id, title, start) + creatorName 추가
        const mapped = data.map((m) => ({
          id: m.meeting_id,
          title: m.title,
          start: new Date(m.start_time).getTime(),
          creatorName: m.creator_name,
        }));
        setMeetings(mapped);
      })
      .catch((err) => console.error("미팅 불러오기 실패:", err));
  };

  const getTeamData = function () {
    try {
      axios({
        method: "GET",
        url: `/teams/${teamId}`,
      })
        .then((res) => {
          setTeamData(res.data);
        })
        .catch((err) => console.log("에러발생", err));
    } catch (e) {
      console.log("에러발생");
    }
  };

  const fetchMembers = async function () {
    try {
      axios({
        method: "GET",
        url: `/team-members/${teamId}`,
      }).then((res) => {
        const data = res.data;
        const isMember = data.some((m) => m.userId === Number(userId));
        if (!isMember) {
          // 팀 멤버가 아니면 팀 목록으로 돌려보내기
          navigate("/teams", { replace: true });
          return;
        }
        const filteredMember = data.filter(
          (member) => member.userId !== userId
        );
        setTeamMembers(filteredMember);
        fetchMeetings();
        getTeamData();
      });
    } catch (e) {
      // API 에러(404 등)도 팀 목록으로 보내기
      navigate("/teams", { replace: true });
    }
  };

  useEffect(() => {
    fetchMembers();
  }, []);

  if (!teamData || !meetings || !teamMembers) {
    return <div className="text-center mt-20">로딩 중...</div>;
  }

  return (
    <div className="min-h-screen bg-[#F8FAFF]">
      <main className="w-[80%] mx-auto px-6 py-8">
        {/* 타이틀, 태그, 참여 버튼 */}
        <div className="flex items-center justify-between">
          <div className="flex items-center justify-center">
            <img
              src={teamData.profileImage}
              alt=""
              className="rounded-full w-[150px] h-[150px]"
            />
            <div className="ml-8">
              <h1 className="text-2xl font-bold text-gray-800">
                {teamData.name}
              </h1>
              <p className="text-gray-500 mt-2">#{teamData.category}</p>
            </div>
          </div>
          {isLeader && (
            <Button
              variant="lavender"
              className="h-10"
              onClick={() => navigate(`/teams/${teamId}/manager`)}
            >
              관리자 페이지
            </Button>
          )}
          <Button variant="lavender" className="h-10">
            참여하기
          </Button>
        </div>

        {/* 커스텀 탭 네비게이션 */}
        <div className="flex border-2 bg-white border-[#A593E0] justify-center gap-[20%] items-center w-full h-[40px] mt-12 rounded-full mx-auto">
          {tabs.map((tab) => (
            <p
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`mx-12 cursor-pointer transition-colors ${
                activeTab === tab.key
                  ? "text-[#A593E0] font-bold"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              {tab.label}
            </p>
          ))}
        </div>

        {/* 탭 콘텐츠 */}
        <div className="mt-6">
          {activeTab === "schedule" && (
            <div className="bg-white rounded-xl shadow p-4">
              <MeetingCalendar
                meetings={meetings}
                onDateSelect={() => {}}
                onCreated={fetchMeetings}
              />
            </div>
          )}

          {activeTab === "minutes" && (
            <div className="bg-white rounded-xl shadow p-6">
              {meetings.length > 0 ? (
                meetings.map((m) => (
                  <MeetingList
                    key={m.id}
                    teamId={teamId}
                    meetingId={m.id}
                    meetingDate={new Date(m.start).toLocaleDateString()}
                    meetingTitle={m.title}
                    meetingManger={m.creatorName}
                  />
                ))
              ) : (
                <p className="text-gray-500 text-center">
                  등록된 회의록이 없습니다.
                </p>
              )}
            </div>
          )}

          {activeTab === "members" && (
            <div className="bg-white rounded-xl shadow p-6 text-center text-gray-500">
              멤버 콘텐츠 영역
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
