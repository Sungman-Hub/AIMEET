import React, { useState, useEffect, useMemo } from "react";
import {
  ArrowLeft,
  Calendar,
  Clock,
  User,
  Users,
  Edit3,
  Save,
  X,
  AlertCircle,
} from "lucide-react";
import { format } from "date-fns";
import axios from "@/apis/axiosInstance";
import { useParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/Button";
import DateSelect from "@/components/DateSelect";
import TimeSelect from "@/components/TimeSelect";
import ReactMarkdown from "react-markdown";

const SummaryPage = () => {
  const { teamId, meetingId } = useParams();

  const [meetingData, setMeetingData] = useState(null);
  const [editMode, setEditMode] = useState(false);
  const [editData, setEditData] = useState({});
  const [currentTime] = useState(new Date());
  const [endTimeError, setEndTimeError] = useState("");
  const [showAlert, setShowAlert] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (!meetingId) return;

    // 회의 정보 조회
    axios
      .get(`/meetings/${meetingId}`)
      .then((res) => setMeetingData(res.data))
      .catch((err) => console.error("회의 정보 조회 실패:", err));
  }, [meetingId]);

  // "오늘" 기준 날짜(00:00:00)
  const today = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }, []);

  // 선택된 날짜(00:00:00)
  const selectedDate = useMemo(() => {
    if (!editData.date) return null;
    const d = new Date(editData.date);
    d.setHours(0, 0, 0, 0);
    return d;
  }, [editData.date]);

  // 오늘인지 여부
  const isToday = selectedDate?.getTime() === today.getTime();

  // 회의 before, ongoing, after 판별
  const meetingStatus = useMemo(() => {
    if (!meetingData) return "";
    const startTime = new Date(meetingData.start_time);
    const endTime = new Date(meetingData.end_time);
    if (currentTime < startTime) return "before";
    if (currentTime >= startTime && currentTime <= endTime) return "ongoing";
    return "after";
  }, [meetingData, currentTime]);

  // 회의 수정가능 항목 확인
  const editableFields = useMemo(() => {
    switch (meetingStatus) {
      case "before":
        return ["title", "date", "startTime", "endTime"];
      case "after":
        return ["title", "summary"];
      default:
        return [];
    }
  }, [meetingStatus]);

  // 30분 간격으로 시간 옵션
  const generateTimeOptions = (minTime = null) => {
    const times = [];
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    for (let i = 0; i < 48; i++) {
      const time = new Date(start);
      time.setMinutes(i * 30);
      if (!minTime || time > minTime) {
        times.push({
          value: time,
          label: time.toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }),
        });
      }
    }
    return times;
  };

  const handleEditStart = () => {
    const startTime = new Date(meetingData.start_time);
    const endTime = new Date(meetingData.end_time);
    setEditData({
      title: meetingData.title,
      date: startTime.toISOString().split("T")[0],
      startTime,
      endTime,
      summary: meetingData.summary || "",
    });
    setEditMode(true);
    setEndTimeError("");
    setShowAlert(false);
  };

  const handleEditCancel = () => {
    setEditMode(false);
    setEditData({});
    setEndTimeError("");
    setShowAlert(false);
  };

  // 날짜 변경 시 시간 초기화
  const handleDateChange = (date) => {
    setEditData((prev) => ({ ...prev, date, startTime: null, endTime: null }));
    setEndTimeError("");
    setShowAlert(false);
  };

  // 시작 시간 변경 시 종료 시간 리셋 & 에러 검사
  const handleStartTimeChange = (time) => {
    setEditData((prev) => ({ ...prev, startTime: time, endTime: null }));
    if (editData.endTime && time >= editData.endTime) {
      setEndTimeError("회의 종료 시간은 시작 시간보다 늦어야 합니다.");
    } else {
      setEndTimeError("");
    }
    setShowAlert(false);
  };

  // 종료 시간 변경 시 시작 시간 대비 검사
  const handleEndTimeChange = (time) => {
    if (editData.startTime && time <= editData.startTime) {
      setEndTimeError("회의 종료 시간은 시작 시간보다 늦어야 합니다.");
      setEditData((prev) => ({ ...prev, endTime: null }));
    } else {
      setEndTimeError("");
      setEditData((prev) => ({ ...prev, endTime: time }));
    }
    setShowAlert(false);
  };

  const handleEditSave = () => {
    if (!isFormValid()) {
      setShowAlert(true);
      return;
    }

    const updatedFields = {};
    if (editableFields.includes("title")) updatedFields.title = editData.title;
    if (
      editableFields.includes("startTime") &&
      editableFields.includes("date")
    ) {
      const [year, month, day] = editData.date.split("-").map(Number);
      const start = new Date(editData.startTime);
      const startDateTime = new Date(
        year,
        month - 1,
        day,
        start.getHours(),
        start.getMinutes(),
        0
      );
      updatedFields.startTime = startDateTime.toISOString();
    }
    if (editableFields.includes("endTime") && editableFields.includes("date")) {
      const [year, month, day] = editData.date.split("-").map(Number);
      const end = new Date(editData.endTime);
      const endDateTime = new Date(
        year,
        month - 1,
        day,
        end.getHours(),
        end.getMinutes(),
        0
      );
      updatedFields.endTime = endDateTime.toISOString();
    }
    if (editableFields.includes("summary"))
      updatedFields.summary = editData.summary;

    // 회의 정보 수정
    axios
      .patch(`/meetings/${meetingId}`, updatedFields)
      .then(() => axios.get(`/meetings/${meetingId}`))
      .then((res) => {
        setMeetingData(res.data);
        setEditMode(false);
        setEditData({});
      })
      .catch((err) => console.error("회의 정보 수정 실패:", err));
  };

  // 유효성 검사
  const isFormValid = () => {
    if (editableFields.includes("title") && !editData.title?.trim())
      return false;
    if (editableFields.includes("date") && !editData.date) return false;
    if (editableFields.includes("startTime") && !editData.startTime)
      return false;
    if (editableFields.includes("endTime") && !editData.endTime) return false;
    if (
      editableFields.includes("startTime") &&
      editableFields.includes("endTime") &&
      editData.endTime <= editData.startTime
    )
      return false;
    if (endTimeError) return false;
    return true;
  };

  const getStatusMessage = () => {
    switch (meetingStatus) {
      case "before":
        return {
          status: false,
          text: "예정",
          color: "text-green-600",
          bg: "bg-gray-50",
        };
      case "ongoing":
        return {
          status: true,
          text: "입장하기",
          color: "text-blue-600",
          bg: "bg-blue-50",
        };
      case "after":
        return {
          status: false,
          text: "종료",
          color: "text-gray-600",
          bg: "bg-gray-50",
        };
      default:
        return { text: "", color: "", bg: "" };
    }
  };

  if (!meetingData)
    return <div className="text-center mt-20">회의 정보를 불러오는 중...</div>;

  const statusInfo = getStatusMessage();
  const meetingDate = new Date(meetingData.start_time);
  const meetingStart = new Date(meetingData.start_time).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
  const meetingEnd = new Date(meetingData.end_time).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <div className="min-h-screen w-full bg-[#f8faff] p-4">
      <div className="max-w-6xl mx-auto flex flex-col h-full">
        <div className="bg-white border border-purple-200 rounded-2xl shadow-lg overflow-hidden">
          {/* 헤더 */}
          <div className="bg-gradient-to-r from-purple-50 to-indigo-50 px-6 py-6 border-b border-purple-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <button
                  onClick={() => navigate(`/teams/${teamId}`)}
                  className="p-2 rounded-full hover:bg-white/80 transition-colors duration-200"
                >
                  <ArrowLeft className="w-6 h-6 text-purple-600" />
                </button>
                <h1 className="text-2xl md:text-3xl font-bold text-gray-800">
                  회의 요약
                </h1>
              </div>

              {/* 상태 표시 */}
              {statusInfo.status ? (
                <button
                  className={`cursor-pointer px-3 py-1 rounded-full text-sm font-medium ${statusInfo.color} ${statusInfo.bg}`}
                >
                  {statusInfo.text}
                </button>
              ) : (
                <div
                  className={`px-3 py-1 rounded-full text-sm font-medium ${statusInfo.color} ${statusInfo.bg}`}
                >
                  {statusInfo.text}
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-col lg:flex-row flex-1 min-h-[450px] items-stretch">
            {/* 왼쪽 정보 패널 */}
            <div className="lg:w-1/3 p-6 bg-gray-50/50 border-r border-purple-100 flex flex-col">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-semibold text-gray-700">
                  회의 정보
                </h2>
                {meetingStatus === "ongoing" && (
                  <div className="flex items-center gap-1 text-sm text-orange-600">
                    <AlertCircle className="w-4 h-4" />
                    <span>수정 불가</span>
                  </div>
                )}
              </div>

              <div className="space-y-4">
                {/* 담당자 */}
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-purple-100 rounded-lg">
                    <User className="w-4 h-4 text-purple-600" />
                  </div>
                  <div>
                    <div className="text-sm text-gray-500">담당자</div>
                    <div className="font-medium text-gray-800">
                      {meetingData.creator_name}
                    </div>
                  </div>
                </div>

                {/* 회의일 */}
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-blue-100 rounded-lg">
                    <Calendar className="w-4 h-4 text-blue-600" />
                  </div>
                  <div className="flex-1">
                    <div className="text-sm text-gray-500">회의일</div>
                    {editMode && editableFields.includes("date") ? (
                      <DateSelect
                        value={editData.date ? new Date(editData.date) : null}
                        onChange={(date) => {
                          const formatted = format(date, "yyyy-MM-dd");
                          handleDateChange(formatted);
                        }}
                        placeholder="회의 날짜를 선택하세요"
                      />
                    ) : (
                      <div className="text-sm text-gray-800">
                        {meetingDate.toLocaleDateString()}
                      </div>
                    )}
                  </div>
                </div>

                {/* 회의 시간 */}
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-green-100 rounded-lg">
                    <Clock className="w-4 h-4 text-green-600" />
                  </div>
                  <div className="flex-1">
                    <div className="text-sm text-gray-500 mb-1">회의 시간</div>
                    {editMode && editableFields.includes("startTime") ? (
                      <div className="grid grid-cols-[1fr_auto_1fr] gap-2 items-center">
                        {/* 시작 시간 */}
                        <TimeSelect
                          value={editData.startTime}
                          onChange={handleStartTimeChange}
                          placeholder="시작 시간"
                          minTime={isToday ? new Date() : undefined}
                          label={null}
                        />

                        {/* 구분 기호 */}
                        <span className="text-gray-600 text-center">~</span>

                        {/* 종료 시간 */}
                        <TimeSelect
                          value={editData.endTime}
                          onChange={handleEndTimeChange}
                          placeholder="종료 시간"
                          minTime={editData.startTime}
                          disabled={!editData.startTime}
                          label={null}
                        />
                      </div>
                    ) : (
                      <div className="text-sm  text-gray-800">
                        {meetingStart} ~ {meetingEnd}
                      </div>
                    )}
                    {endTimeError && (
                      <p className="text-red-500 text-xs mt-1">
                        {endTimeError}
                      </p>
                    )}
                  </div>
                </div>

                {/* 참석자 */}
                <div className="flex items-start gap-3">
                  <div className="p-2 bg-orange-100 rounded-lg">
                    <Users className="w-4 h-4 text-orange-600" />
                  </div>
                  <div className="flex-1">
                    <div className="text-sm text-gray-500 mb-2">참석자</div>
                    <div className="space-y-1">
                      {meetingData.attendance &&
                      meetingData.attendance.length > 0 ? (
                        meetingData.attendance.map((attendee) => (
                          <div
                            key={attendee.user_id}
                            className="px-3 py-1 bg-white rounded-full text-sm font-medium text-gray-700 border"
                          >
                            {attendee.user_name}
                          </div>
                        ))
                      ) : (
                        <div className="text-sm text-gray-400">
                          참석자 정보 없음
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 오른쪽 컨텐츠 영역 */}
            <div className="lg:w-2/3 flex flex-col flex-1">
              {/* 제목 섹션 */}
              <div className="px-6 py-4 bg-gradient-to-r from-purple-50 to-indigo-50 border-b border-purple-100">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-1 h-6 bg-purple-500 rounded-full"></div>
                  <span className="text-sm font-medium text-purple-700">
                    회의 제목
                  </span>
                </div>
                {editMode && editableFields.includes("title") ? (
                  <input
                    type="text"
                    value={editData.title}
                    onChange={(e) =>
                      setEditData((prev) => ({
                        ...prev,
                        title: e.target.value,
                      }))
                    }
                    className="w-full text-2xl font-bold text-purple-800 border-none outline-none bg-transparent placeholder:text-purple-400"
                    placeholder="회의 제목을 입력하세요"
                  />
                ) : (
                  <h2 className="text-2xl font-bold text-purple-800">
                    {meetingData.title}
                  </h2>
                )}
              </div>

              {/* 요약 내용 섹션 */}
              <div className="flex-1 flex flex-col">
                <div className="flex-1 p-6 overflow-hidden">
                  {meetingData.summary ? (
                    editMode && editableFields.includes("summary") ? (
                      <div className="h-full">
                        <textarea
                          value={editData.summary}
                          onChange={(e) => {
                            setEditData((prev) => ({
                              ...prev,
                              summary: e.target.value,
                            }));
                            // 자동 높이 조정
                            e.target.style.height = "auto";
                            e.target.style.height =
                              Math.max(500, e.target.scrollHeight) + "px";
                          }}
                          className="w-full min-h-[500px] p-4 border border-gray-300 rounded-lg resize-none focus:border-purple-500 focus:ring-2 focus:ring-purple-200 outline-none transition-all duration-200"
                          placeholder="회의 요약을 입력하세요."
                          style={{
                            fontFamily:
                              'ui-monospace, SFMono-Regular, "SF Mono", Menlo, Monaco, Consolas, monospace',
                            fontSize: "14px",
                            lineHeight: "1.5",
                          }}
                        />
                      </div>
                    ) : (
                      // 마크다운 커스텀
                      <ReactMarkdown
                        components={{
                          h1: ({ ...props }) => (
                            <h1
                              className="text-2xl font-bold mt-6 mb-4"
                              {...props}
                            />
                          ),
                          h2: ({ ...props }) => (
                            <h2
                              className="text-xl font-semibold mt-4 mb-3"
                              {...props}
                            />
                          ),
                          li: ({ ...props }) => (
                            <li className="ml-4 mb-1 list-disc" {...props} />
                          ),
                          p: ({ ...props }) => (
                            <p className="mb-2" {...props} />
                          ),
                        }}
                      >
                        {meetingData.summary}
                      </ReactMarkdown>
                    )
                  ) : (
                    <div className="flex flex-col items-center justify-center h-full text-center min-h-[500px]">
                      <div className="w-32 h-32 mx-auto mb-6 bg-gradient-to-br from-purple-100 to-indigo-100 rounded-full flex items-center justify-center shadow-sm">
                        <div className="text-4xl">📝</div>
                      </div>
                      <h3 className="text-lg font-semibold text-gray-700 mb-2">
                        요약이 준비되지 않았습니다
                      </h3>
                      <p className="text-gray-500 text-sm leading-relaxed max-w-sm">
                        {meetingStatus === "after"
                          ? "수정하기를 통해 회의 요약을 추가해주세요."
                          : "회의 종료 후 요약을 작성할 수 있습니다."}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 수정 버튼 */}
        <div className="flex justify-end mt-4 gap-2">
          {editMode ? (
            <>
              <button
                onClick={handleEditCancel}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors flex items-center gap-2"
              >
                <X className="w-4 h-4" />
                취소
              </button>
              <Button
                variant={isFormValid() ? "lavender" : "gray"}
                disabled={!isFormValid()}
                onClick={handleEditSave}
              >
                <Save className="w-4 h-4" />
                수정 완료
              </Button>
            </>
          ) : (
            <Button
              variant={meetingStatus === "ongoing" ? "gray" : "lavender"}
              disabled={meetingStatus === "ongoing"}
              onClick={handleEditStart}
            >
              <Edit3 className="w-4 h-4" />
              수정하기
            </Button>
          )}
        </div>

        {/* 수정 안내 메시지 */}
        {editMode && (
          <div className="mt-2 space-y-2">
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <div className="text-sm text-blue-700">
                <strong>수정 가능한 항목:</strong>
                {editableFields.includes("title") && " 제목"}
                {editableFields.includes("date") && " 날짜"}
                {editableFields.includes("startTime") && " 시작시간"}
                {editableFields.includes("endTime") && " 종료시간"}
                {editableFields.includes("summary") && " 요약내용"}
                {editableFields.length === 0 &&
                  " 수정할 수 있는 항목이 없습니다."}
              </div>
            </div>
            {showAlert && !isFormValid() && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-red-700 text-sm">
                  모든 필드를 정확히 입력해주세요.
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default SummaryPage;
