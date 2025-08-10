import React, { useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";

const isSameDay = (a, b) =>
  a &&
  b &&
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate();

export default function TeamCalendar({ meetings, onDateSelect, selectedDate }) {
  const [currentMonth, setCurrentMonth] = useState(new Date());

  const getDaysInMonth = (date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    const days = [];

    // 이전 달 말일 채우기
    for (let i = 0; i < startingDayOfWeek; i++) {
      const prevDate = new Date(year, month, -startingDayOfWeek + i + 1);
      days.push({ date: prevDate, isCurrentMonth: false });
    }
    // 이번 달
    for (let day = 1; day <= daysInMonth; day++) {
      const d = new Date(year, month, day);
      days.push({ date: d, isCurrentMonth: true });
    }
    // 다음 달 채우기 (6행 * 7열 = 42칸)
    const remaining = 42 - days.length;
    for (let day = 1; day <= remaining; day++) {
      const nextDate = new Date(year, month + 1, day);
      days.push({ date: nextDate, isCurrentMonth: false });
    }
    return days;
  };

  const days = getDaysInMonth(currentMonth);
  const monthNames = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];

  const getMeetingsForDate = (date) =>
    meetings.filter((m) => m.start && isSameDay(m.start, date));

  const navigateMonth = (dir) => {
    setCurrentMonth((prev) => {
      const nd = new Date(prev);
      nd.setMonth(prev.getMonth() + dir);
      return nd;
    });
  };

  return (
    <div className="bg-white rounded-2xl p-6">
      {/* 헤더 */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-gray-800">
          {monthNames[currentMonth.getMonth()]} {currentMonth.getFullYear()}
        </h2>
        <div className="flex gap-2">
          <button
            onClick={() => navigateMonth(-1)}
            className="p-2 rounded-xl bg-gray-100 hover:bg-gray-200 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <button
            onClick={() => navigateMonth(1)}
            className="p-2 rounded-xl bg-gray-100 hover:bg-gray-200 transition-colors"
          >
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* 요일 */}
      <div className="grid grid-cols-7 gap-1 mb-2">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
          <div
            key={day}
            className="p-2 text-center text-xs font-semibold text-gray-500 uppercase"
          >
            {day}
          </div>
        ))}
      </div>

      {/* 날짜 그리드 (제목 표시 버전) */}
      <div className="grid grid-cols-7 gap-2">
        {days.map((day, idx) => {
          const dayMeetings = getMeetingsForDate(day.date);
          const isSelected = selectedDate && isSameDay(selectedDate, day.date);
          const isToday = isSameDay(day.date, new Date());

          return (
            <button
              key={idx}
              onClick={() => onDateSelect(day.date)}
              className={`
                relative p-2 min-h-[6rem] rounded-xl border transition-all duration-200 text-left
                ${
                  day.isCurrentMonth
                    ? "text-gray-800 hover:bg-purple-50"
                    : "text-gray-400 hover:bg-gray-50"
                }
                ${
                  isSelected
                    ? "bg-gradient-to-br from-[#A594E0] to-[#8B74C9] text-white shadow-lg"
                    : "border-transparent"
                }
                ${
                  isToday && !isSelected
                    ? "bg-purple-100 border-purple-200 font-bold"
                    : ""
                }
              `}
            >
              <div
                className={`text-sm font-semibold ${
                  isSelected ? "text-white" : ""
                }`}
              >
                {day.date.getDate()}
              </div>

              {dayMeetings.length > 0 && (
                <div className="mt-1 space-y-0.5">
                  {dayMeetings.slice(0, 3).map((m, i) => (
                    <div
                      key={i}
                      className={`truncate text-[11px] leading-tight ${
                        isSelected ? "text-white/95" : "text-[#8B74C9]"
                      }`}
                      title={m.title}
                    >
                      {m.title}
                    </div>
                  ))}
                  {dayMeetings.length > 3 && (
                    <div
                      className={`text-[10px] ${
                        isSelected ? "text-white/80" : "text-gray-500"
                      }`}
                    >
                      +{dayMeetings.length - 3} more
                    </div>
                  )}
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
