import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "@/apis/axiosInstance";

// 기존 컴포넌트 교체
const MeetingStatusBadge = ({ status, onEnter }) => {
  const colorMap = {
    입장하기: "bg-green-400 text-white",
    예정: "bg-sky-400 text-white",
    종료: "bg-red-400 text-white",
  };
  const base = `px-3 py-1 rounded-full text-sm font-semibold ${colorMap[status]}`;

  // 상태가 "입장하기"일 때만 클릭 가능 버튼으로 렌더
  if (status === "입장하기") {
    return (
      <button
        type="button"
        className={`${base} cursor-pointer hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-400`}
        onClick={(e) => {
          e.stopPropagation();     // 카드 onClick 방지
          onEnter?.();
        }}
      >
        {status}
      </button>
    );
  }

  // 나머지는 기존처럼 뱃지(span)
  return <span className={base}>{status}</span>;
};


const formatDateRange = (start, end) => {
  const startDate = new Date(start);
  const endDate = new Date(end);
  return `${startDate.toLocaleDateString()} ${startDate.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  })} ~ ${endDate.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  })}`;
};

const TeamMeetingList = ({ teamId }) => {
  const [meetings, setMeetings] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    if (!teamId) return;

    axios
      .get(`/teams/${teamId}/meetings`)
      .then((res) => {
        const sorted = res.data.sort((a, b) => new Date(b.start_time) - new Date(a.start_time)).slice(0, 5);
        setMeetings(sorted);
        console.log(sorted);
      })
      .catch((err) => {
        console.error("회의 목록 불러오기 실패:", err);
      });
  }, [teamId]);

  const getMeetingStatus = (startTime, endTime) => {
    const now = new Date();
    if (now < new Date(startTime)) return "예정";
    if (now > new Date(endTime)) return "종료";
    return "입장하기";
  };

  if (meetings.length === 0) {
    return <p className="text-gray-400 text-center mt-4">생성된 회의가 없습니다.</p>;
  }

  return (
    <div className="flex flex-col gap-4 mt-4">
      {meetings.map((meeting) => {
        const status = getMeetingStatus(meeting.start_time, meeting.end_time);

        const openDetail = () => {
          navigate(`/teams/${teamId}/meetingMinutes/${meeting.meeting_id}`);
        };

        const enterRoom = () => {
          const token = localStorage.getItem("accessToken");
          const myName = localStorage.getItem("userId");
          const roomName = meeting.meeting_id;
          const creatorId = meeting.creator_id;
          const title = meeting.title;
          navigate("/meeting/room", { state: { token, myName, roomName, creatorId, title } });
        };

        return (
          <div
            key={meeting.meeting_id}
            onClick={openDetail}
            role="button" tabIndex={0}
            onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && openDetail()}
            className="flex justify-between items-center w-full bg-white rounded-2xl p-4 cursor-pointer hover:bg-gray-50 transition-colors border border-gray-100"
          >
            <div>
              <p className="font-bold text-gray-900">
                <span className="text-gray-700">제목 :</span> {meeting.title}
              </p>
              {/* 담당자 + 참석자 프로필 */}
              <div className="flex items-center mt-1 gap-8">
                <p className="text-sm text-gray-600">
                  <span className="font-semibold">담당자 :</span> {meeting.creator_name}
                </p>

                {/* 참가자가 있을 때만 표시 */}
                {meeting.attendees.length > 0 && (
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-gray-600 font-semibold">참가자 :</span>
                    <div className="flex -space-x-2">
                      {meeting.attendees.map((attendee) => (
                        <img
                          key={attendee.user_id}
                          src={attendee.profile_image}
                          alt={attendee.nickname}
                          title={attendee.nickname}
                          className="w-6 h-6 rounded-full border border-white shadow-sm"
                          onError={(e) => {
                            e.currentTarget.src = "/default-profile.png"; // 기본 이미지
                          }}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
            <div className="text-right space-y-1">
              <MeetingStatusBadge status={status} onEnter={enterRoom}/>
              <p className="text-sm text-gray-500">
                {formatDateRange(meeting.start_time, meeting.end_time)}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default TeamMeetingList;
