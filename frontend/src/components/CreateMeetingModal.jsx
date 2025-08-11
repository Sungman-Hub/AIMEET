// components/meeting/CreateMeetingModal.jsx
import React, { useState, useEffect } from "react";
import Modal from "@/components/Modal";
import MeetingCreateForm from "@/components/MeetingCreateForm";
import axiosInstance from "@/apis/axiosInstance";
import { useParams } from "react-router-dom";

// ✅ meetings, defaultDate를 캘린더에서 받는다
const CreateMeetingModal = ({
  isOpen,
  onClose,
  onCreated,
  meetings = [],
  defaultDate = null,
}) => {
  const initialForm = { title: "", date: null, startTime: null, endTime: null };
  const [form, setForm] = useState(initialForm);
  const { teamId } = useParams();

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  useEffect(() => {
    if (isOpen) {
      // ✅ 모달 열릴 때 폼 초기화 + 기본 날짜 주입
      setForm((prev) => ({
        ...initialForm,
        date: defaultDate
          ? new Date(new Date(defaultDate).setHours(0, 0, 0, 0))
          : null,
      }));
    }
  }, [isOpen, defaultDate]);

  // ========= [겹침 검증 유틸] =========
  // 끝=시작은 겹침이 아님(요구사항 반영)
  const isOverlap = (aStart, aEnd, bStart, bEnd) =>
    Math.max(aStart, bStart) < Math.min(aEnd, bEnd);

  // 선택한 '날짜'에 HH:mm을 합쳐 같은 날의 ms 타임스탬프로 만든다
  const combineDateAndTimeMs = (day00, timeObj) => {
    if (!day00 || !timeObj) return null;
    const t = new Date(timeObj);
    return new Date(day00).setHours(t.getHours(), t.getMinutes(), 0, 0);
  };

  // 선택된 날짜에 속하는 기존 회의만 추려서 겹침 검사
  const canUseRange = (startMs, endMs, day00) => {
    if (startMs == null || endMs == null) return false;
    if (endMs <= startMs) return false;
    const dayStart = new Date(day00).setHours(0, 0, 0, 0);
    const dayEnd = new Date(day00).setHours(23, 59, 59, 999);
    const todays = meetings.filter(
      (m) => !(m.end <= dayStart || m.start >= dayEnd)
    );
    return !todays.some((m) => isOverlap(startMs, endMs, m.start, m.end));
  };

  const handleSubmit = async () => {
    const { title, date, startTime, endTime } = form;

    if (!title || !date || !startTime || !endTime) {
      alert("모든 필드를 입력해주세요.");
      return;
    }

    // date, startTime, endTime 는 Date 객체라고 가정
    const startDate = new Date(date);
    startDate.setHours(startTime.getHours(), startTime.getMinutes(), 0, 0);

    const endDate = new Date(date);
    endDate.setHours(endTime.getHours(), endTime.getMinutes(), 0, 0);

    // ✅ 제출 직전 중복 검증(클라이언트 1차)
    const day00 = new Date(new Date(date).setHours(0, 0, 0, 0));
    const sMs = startDate.getTime();
    const eMs = endDate.getTime();
    if (!canUseRange(sMs, eMs, day00)) {
      alert(
        "선택하신 시간대에 이미 회의가 있습니다. 다른 시간대를 선택해주세요."
      );
      return;
    }

    // ISO 8601 문자열 (밀리초 제거, Z 포함)
    const toIsoZ = (d) => d.toISOString().replace(/\.\d{3}Z$/, "Z");

    const payload = {
      teamId: Number(teamId),
      creatorId: Number(localStorage.getItem("userId")),
      title,
      startTime: toIsoZ(startDate), // e.g. "2025-07-22T10:00:00Z"
      endTime: toIsoZ(endDate), // e.g. "2025-07-22T11:00:00Z"
    };

    console.log("회의 생성 데이터:", payload);

    try {
      // ⚠️ 서버에서도 동일한 겹침 검증을 반드시 수행해서 경쟁상황을 막아주세요.
      onClose();
      const { data: created } = await axiosInstance.post("/meetings", payload);
      onCreated?.(created);
    } catch (error) {
      console.error("회의 생성 실패:", error);
      alert("회의 생성 중 오류가 발생했습니다.");
    }
  };

  if (!isOpen) return null;

  return (
    <Modal title="회의 생성" onClose={onClose}>
      <MeetingCreateForm
        formData={form}
        onChange={handleChange}
        onSubmit={handleSubmit}
        // ✅ 폼에서 시간 옵션 비활성화에 사용할 회의 목록 전달
        meetings={meetings}
      />
    </Modal>
  );
};

export default CreateMeetingModal;
