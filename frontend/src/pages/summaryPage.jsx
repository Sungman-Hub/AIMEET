import { useParams } from "react-router-dom";
import { useState, useEffect } from "react";
import axios from "@/apis/axiosInstance";
import { Button } from "../components/Button";
import { ArrowLeft, Calendar, Clock, User, Users } from "lucide-react";
import ReactMarkdown from "react-markdown";

const SummaryPage = () => {
    const { meetingId } = useParams();
    const [meetingData, setMeetingData] = useState(null);

    useEffect(() => {
        if (!meetingId) return;

        axios.get(`/meetings/${meetingId}`)
        .then((res) => {
            console.log("📦 meetingData 응답:", res.data);
            setMeetingData(res.data);
        })
        .catch((err) => {
            console.error("회의 정보를 불러오는 중 에러 발생:", err);
        });
    }, [meetingId]);

    const changeSummaryData = () => {
        console.log("요약 수정 클릭됨");
    };

    if (!meetingData) {
        return <div className="text-center mt-20">회의 정보를 불러오는 중...</div>;
    }

    const { creator_name, start_time, end_time, attendance, summary } = meetingData;
    const meetingDate = new Date(start_time);
    const meetingStart = new Date(start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const meetingEnd = new Date(end_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return (
    <div className="min-h-screen w-full bg-[#f8faff] p-4">
      <div className="max-w-6xl mx-auto flex flex-col h-full">
        {/* 메인 카드 */}
        <div className="bg-white border border-purple-200 rounded-2xl shadow-lg overflow-hidden">
          {/* 헤더 */}
          <div className="bg-gradient-to-r from-purple-50 to-indigo-50 px-6 py-6 border-b border-purple-200">
            <div className="flex items-center gap-4">
              <button 
                onClick={() => window.history.back()} 
                className="p-2 rounded-full hover:bg-white/80 transition-colors duration-200"
              >
                <ArrowLeft className="w-6 h-6 text-purple-600" />
              </button>
              <h1 className="text-2xl md:text-3xl font-bold text-gray-800">회의 요약</h1>
            </div>
          </div>

          {/* 컨텐츠 영역 */}
          <div className="flex flex-col lg:flex-row flex-1 min-h-[450px] items-stretch">
            {/* 왼쪽 정보 패널 */}
            <div className="lg:w-1/3 p-6 bg-gray-50/50 border-r border-purple-100 flex flex-col">
              <h2 className="text-lg font-semibold text-gray-700 mb-6">회의 정보</h2>
              
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-purple-100 rounded-lg">
                    <User className="w-4 h-4 text-purple-600" />
                  </div>
                  <div>
                    <div className="text-sm text-gray-500">담당자</div>
                    <div className="font-medium text-gray-800">{creator_name}</div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="p-2 bg-blue-100 rounded-lg">
                    <Calendar className="w-4 h-4 text-blue-600" />
                  </div>
                  <div>
                    <div className="text-sm text-gray-500">회의일</div>
                    <div className="font-medium text-gray-800">{meetingDate.toLocaleDateString()}</div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="p-2 bg-green-100 rounded-lg">
                    <Clock className="w-4 h-4 text-green-600" />
                  </div>
                  <div>
                    <div className="text-sm text-gray-500">회의 시간</div>
                    <div className="font-medium text-gray-800">{meetingStart} ~ {meetingEnd}</div>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="p-2 bg-orange-100 rounded-lg">
                    <Users className="w-4 h-4 text-orange-600" />
                  </div>
                  <div className="flex-1">
                    <div className="text-sm text-gray-500 mb-2">참석자</div>
                    <div className="space-y-1">
                      {attendance && attendance.length > 0 ? (
                        attendance.map((attendee) => (
                            <div
                            key={attendee.user_id}
                            className="px-3 py-1 bg-white rounded-full text-sm font-medium text-gray-700 border"
                            >
                            {attendee.user_name}
                            </div>
                        ))
                        ) : (
                        <div className="text-sm text-gray-400">참석자 정보 없음</div>
                        )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 오른쪽 컨텐츠 영역 */}
            <div className="lg:w-2/3 p-6 flex flex-col justify-center items-center flex-1">
              {summary ? (
                <>
                  <ReactMarkdown>{summary}</ReactMarkdown>
                </>
              ) : (
              <div className="text-center max-w-md">
                {/* 아이콘 */}
                <div className="w-48 h-48 mx-auto mb-6 bg-gradient-to-br from-purple-100 to-indigo-100 rounded-full flex items-center justify-center">
                  <div className="w-32 h-32 bg-white rounded-full flex items-center justify-center shadow-md">
                    <div className="text-6xl">📝</div>
                  </div>
                </div>
                
                {/* 메시지 */}
                <h3 className="text-xl font-semibold text-gray-700 mb-3">요약이 준비되지 않았습니다</h3>
                <p className="text-gray-500 leading-relaxed">
                  아래 수정하기 버튼을 클릭하여<br />
                  회의 내용을 수정해 주세요.
                </p>
              </div>
              )}
            </div>
          </div>
        </div>

        {/* 수정 버튼 */}
        <div className="flex justify-end mt-4">
            <Button
            variant="lavender"
            onClick={changeSummaryData}
            className="text-md"
            >
            수정하기
            </Button>
        </div>
      </div>
    </div>
  );
};

export default SummaryPage;