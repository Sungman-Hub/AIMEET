// components/meeting/CreateMeetingModal.jsx
import React, { useState, useEffect } from "react";
import Modal from "@/components/Modal";
import MeetingCreateForm from "@/components/MeetingCreateForm";
import axiosInstance from "@/apis/axiosInstance";

const CreateMeetingModal = ({ isOpen, onClose, onCreated }) => {
    const initialForm = { title: "", date: null, startTime: null, endTime: null };
    const [form, setForm] = useState(initialForm);

    const handleChange = (field, value) => {
        setForm((prev) => ({ ...prev, [field]: value }));
    };
    useEffect(() => {
        if (isOpen) {
            setForm(initialForm);
        }
    }, [isOpen]);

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

        // ISO 8601 문자열 (밀리초 제거, Z 포함)
        const toIsoZ = (d) =>
            d.toISOString().replace(/\.\d{3}Z$/, "Z");

        const payload = {
            // teamId: Number(localStorage.getItem("teamId")),
            teamId: 1,
            creatorId: Number(localStorage.getItem("userId")),
            title,
            startTime: toIsoZ(startDate), // e.g. "2025-07-22T10:00:00Z"
            endTime: toIsoZ(endDate),   // e.g. "2025-07-22T11:00:00Z"
        };

        console.log("회의 생성 데이터:", payload);

        try {
            await axiosInstance.post("/meetings", payload);
            onCreated?.();
            onClose();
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
            />
        </Modal>
    );
};

export default CreateMeetingModal;
