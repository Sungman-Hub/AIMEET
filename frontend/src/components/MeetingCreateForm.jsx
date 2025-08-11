// components/MeetingCreateForm.jsx
import React, { useState, useMemo } from "react";
import TextField from "@/components/TextField";
import Select from "@/components/Select";
import DateSelect from "@/components/DateSelect";
import TimeSelect from "@/components/TimeSelect";
import { Button } from "@/components/Button";
import CooldownButton from "./CooldownButton";

// ✅ meetings: TeamSchedulePage에서 내려받은 전체 회의 목록 (start/end가 ms 단위)
const MeetingCreateForm = ({ formData, onChange, onSubmit, meetings = [] }) => {
  // “오늘” 기준 날짜(00:00:00)
  const today = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }, []);

  // 선택된 날짜(00:00:00)
  const selectedDate = useMemo(() => {
    if (!formData.date) return null;
    const d = new Date(formData.date);
    d.setHours(0, 0, 0, 0);
    return d;
  }, [formData.date]);

  // 오늘인지 여부
  const isToday = selectedDate?.getTime() === today.getTime();

  // 에러 & 알림
  const [endTimeError, setEndTimeError] = useState("");
  const [showAlert, setShowAlert] = useState(false);

  // ====== [유틸] 날짜 + '시각'을 같은 날짜의 ms로 정규화 ======
  // react-datepicker의 time picker는 Date 객체에 "오늘" 날짜가 섞여있을 수 있으므로
  // 선택된 '날짜'의 00:00:00 기준으로 시각만 옮겨 심어서 ms 범위를 만듭니다.
  function combineDateAndTimeMs(day00, timeObj) {
    if (!day00 || !timeObj) return null;
    const t = new Date(timeObj); // HH:mm을 가진 Date
    const ms = new Date(day00).setHours(t.getHours(), t.getMinutes(), 0, 0);
    return ms;
  }

  // ====== [유틸] 구간 겹침 여부 ======
  function isOverlap(aStart, aEnd, bStart, bEnd) {
    // 끝=시작은 허용한다면 '<' / 허용 안하면 '<=' 로 바꾸세요.
    return Math.max(aStart, bStart) < Math.min(aEnd, bEnd);
  }

  // ====== [메모] 선택한 날짜의 회의 구간 목록 ======
  const occupiedRanges = useMemo(() => {
    if (!selectedDate) return [];
    const dayStart = new Date(selectedDate).setHours(0, 0, 0, 0);
    const dayEnd = new Date(selectedDate).setHours(23, 59, 59, 999);
    // 같은 날에 걸친 회의만 필터링
    return meetings
      .filter((m) => !(m.end <= dayStart || m.start >= dayEnd))
      .map((m) => ({ start: m.start, end: m.end }));
  }, [meetings, selectedDate]);

  // ====== 시작/종료 후보가 '회의들과 겹치지 않는가' 검사 ======
  function canUseRange(startMs, endMs) {
    if (startMs == null || endMs == null) return false;
    if (endMs <= startMs) return false;
    return !occupiedRanges.some((r) =>
      isOverlap(startMs, endMs, r.start, r.end)
    );
  }

  // 날짜 변경 → 시간 초기화
  const handleDateChange = (date) => {
    onChange("date", date);
    onChange("startTime", null);
    onChange("endTime", null);
    setEndTimeError("");
    setShowAlert(false);
  };

  // 시작 시간 변경 → 종료 시간 리셋 & 에러 검사
  const handleStartTimeChange = (time) => {
    onChange("startTime", time);
    onChange("endTime", null);
    if (formData.endTime && time >= formData.endTime) {
      setEndTimeError("회의 종료 시간은 시작 시간보다 늦어야 합니다.");
    } else {
      setEndTimeError("");
    }
    setShowAlert(false);
  };

  // 종료 시간 변경 → 시작 시간 대비 검사
  const handleEndTimeChange = (time) => {
    if (formData.startTime && time <= formData.startTime) {
      setEndTimeError("회의 종료 시간은 시작 시간보다 늦어야 합니다.");
      onChange("endTime", null);
    } else {
      setEndTimeError("");
      onChange("endTime", time);
    }
    setShowAlert(false);
  };

  // ====== react-datepicker용 필터 함수 (시작 시간) ======
  // - 종료시간이 선택되어 있으면 [candidateStart ~ selectedEnd]가 기존 회의와 겹치면 비활성화
  // - 종료시간이 아직 없으면 최소 길이 30분(현재 인터벌)로 임시 검증
  const filterStartTime = (candidate) => {
    if (!selectedDate) return false;
    const startMs = combineDateAndTimeMs(selectedDate, candidate);
    // 종료가 정해졌으면 그 구간으로 판단
    if (formData.endTime) {
      const endMs = combineDateAndTimeMs(selectedDate, formData.endTime);
      return canUseRange(startMs, endMs);
    } // 종료 미선택 시: 최소 30분 슬롯(인터벌)만큼 임시 확보
    const endMs = startMs + 30 * 60 * 1000;
    return canUseRange(startMs, endMs);
  };

  // ====== react-datepicker용 필터 함수 (종료 시간) ======
  // - 시작시간이 선택되어 있어야 하며, [selectedStart ~ candidateEnd]가 겹치면 비활성화
  const filterEndTime = (candidate) => {
    if (!selectedDate || !formData.startTime) return false;
    const startMs = combineDateAndTimeMs(selectedDate, formData.startTime);
    const endMs = combineDateAndTimeMs(selectedDate, candidate);
    if (endMs <= startMs) return false; // UI 보호 (시작보다 커야 유효)
    return canUseRange(startMs, endMs);
  };

  const isFormValid =
    formData.title &&
    formData.date &&
    formData.startTime &&
    formData.endTime &&
    !endTimeError;

  const handleClick = () => {
    // 제출 전 마지막 중복 검증(경쟁상황 대비 프런트 1차 체크)
    if (isFormValid && selectedDate) {
      const s = combineDateAndTimeMs(selectedDate, formData.startTime);
      const e = combineDateAndTimeMs(selectedDate, formData.endTime);
      if (!canUseRange(s, e)) {
        setShowAlert(true);
        setEndTimeError(
          "선택한 시간대에 이미 회의가 있습니다. 다른 시간대를 선택하세요."
        );
        return;
      }
      onSubmit(); // ✅ 최종적으로는 서버에서도 한 번 더 충돌 검증 권장(409 등)
    } else {
      setShowAlert(true);
    }
  };

  return (
    <div className="w-full bg-white rounded-xl flex flex-col gap-4">
      <TextField
        label="회의 제목"
        placeholder="제목을 입력하세요"
        value={formData.title}
        maxLength={25}
        onChange={(e) => {
          onChange("title", e.target.value);
          setShowAlert(false);
        }}
        className="resize-none"
      />

      <DateSelect
        value={formData.date}
        label="회의 날짜"
        onChange={handleDateChange}
        placeholder="회의 날짜를 선택하세요"
      />

      <div className="flex gap-3">
        {/* 시작 시간: 오늘이면 현재 시각 이후, 아니면 전체 */}
        <div className="w-1/2">
          <TimeSelect
            value={formData.startTime}
            onChange={handleStartTimeChange}
            placeholder="시작 시간 선택"
            label="회의 시작 시간"
            minTime={isToday ? new Date() : undefined}
            // ✅ 겹침 비활성화를 위한 필터 전달
            filterTime={filterStartTime}
          />
        </div>

        {/* 종료 시간: 시작 시간이 선택되어야 활성화, 시작 시간 이후만 */}
        <div className="w-1/2">
          <TimeSelect
            value={formData.endTime}
            onChange={handleEndTimeChange}
            placeholder="종료 시간 선택"
            label="회의 종료 시간"
            minTime={formData.startTime}
            disabled={!formData.startTime}
            // ✅ 겹침 비활성화를 위한 필터 전달
            filterTime={filterEndTime}
          />
        </div>
      </div>

      {endTimeError && (
        <p className="text-red-500 text-sm mt-1">{endTimeError}</p>
      )}
      {showAlert && !isFormValid && (
        <p className="text-red-500 text-sm">모든 필드를 정확히 입력해주세요.</p>
      )}

      <div className="flex justify-end">
        <CooldownButton
          variant={isFormValid ? "lavender" : "gray"}
          disabled={isFormValid ? false : true}
          onClick={handleClick}
        >
          회의 생성
        </CooldownButton>
      </div>
    </div>
  );
};

export default MeetingCreateForm;
