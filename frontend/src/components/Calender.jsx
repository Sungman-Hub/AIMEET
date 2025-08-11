import React, { useState, useMemo, useCallback } from "react";
import Calendar from "react-calendar";
import "react-calendar/dist/Calendar.css";
import styles from "@/components/Calender.module.css";

import PlusButton from "@/components/PlusButton";
import CreateMeetingModal from "@/components/CreateMeetingModal";

// Pastel palette (7색 순환)
const COLORS = [
  "#C9E4F6", // light blue
  "#FADFB6", // pastel yellow
  "#EFD5D5", // soft pink
  "#D4EAD2", // mint green
  "#CFD9ED", // lavender blue
  "#F7C8E0", // light magenta
  "#B8E4CF", // sea‑foam
];

/**
 * meetings = [{ id, title, start (ts or ISO), end? }]
 * onDateSelect: (Date) => void
 * onCreated: () => void  // 회의 생성 후 호출
 */
export default function MeetingCalendar({
  meetings = [],
  onDateSelect,
  onCreated,
}) {
  const [value, setValue] = useState(new Date());
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Date 객체로 파싱 (memo)
  const parsed = useMemo(
    () =>
      meetings.map((m) => {
        let ts = m.start;
        if (typeof ts === "number") {
          if (ts < 1e12) ts *= 1000;
        }
        return { ...m, date: new Date(ts) };
      }),
    [meetings]
  );

  const goMeeting = function (event) {
    event;
  };

  // 날짜별 이벤트 렌더링
  const tileContent = useCallback(
    ({ date, view }) => {
      if (view !== "month") return null;
      const dayMeetings = parsed.filter(
        (m) => m.date.toDateString() === date.toDateString()
      );
      if (!dayMeetings.length) return null;

      return (
        <ul className={styles.eventList}>
          {dayMeetings.slice(0, 3).map((m, idx) => (
            <li
              key={m.id}
              className={styles.eventBar}
              style={{ backgroundColor: COLORS[idx % COLORS.length] }}
              meetingid={m.id}
              title={m.title}
              onClick={goMeeting}
            >
              {m.title}
            </li>
          ))}
          {dayMeetings.length > 3 && (
            <li className={styles.more}>+{dayMeetings.length - 3} more</li>
          )}
        </ul>
      );
    },
    [parsed]
  );

  return (
    <div className={`${styles.wrapper} px-8 py-6 relative`}>
      <Calendar
        onChange={(d) => {
          setValue(d);
          onDateSelect?.(d);
        }}
        value={value}
        tileContent={tileContent}
        calendarType="gregory"
        formatDay={(_, d) => d.getDate()}
        className="w-full"
      />

      {/* 회의 생성 모달 */}
      <CreateMeetingModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onCreated={() => {
          setIsModalOpen(false);
          onCreated?.();
        }}
        // ✅ 현재 화면의 회의 목록을 모달로 넘겨서 겹침 비활성화/검증에 사용
        meetings={meetings}
        // ✅ (선택) 달력에서 고른 날짜를 기본 선택 날짜로
        defaultDate={value}
      />

      {/* 우측 하단 플러스 버튼 */}
      <div className="absolute bottom-4 right-4">
        <PlusButton onClick={() => setIsModalOpen(true)} />
      </div>
    </div>
  );
}
