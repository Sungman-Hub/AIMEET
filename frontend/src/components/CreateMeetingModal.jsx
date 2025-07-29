// components/meeting/CreateMeetingModal.jsx
import React, { useState } from "react";
import Modal from "@/components/Modal";
import MeetingCreateForm from "@/components/MeetingCreateForm";

const CreateMeetingModal = ({ isOpen, onClose }) => {
    const [form, setForm] = useState({
        title: "",
        date: null,
        startTime: null,
        endTime: null,
    });

    const handleChange = (field, value) => {
        setForm((prev) => ({ ...prev, [field]: value }));
    };

    const handleSubmit = () => {
        const { title, date, startTime, endTime } = form;

        if (!date || !startTime || !endTime) {
            alert("날짜 및 시간을 모두 선택해주세요.");
            return;
        }

        const startDate = new Date(date);
        startDate.setHours(startTime.getHours(), startTime.getMinutes(), 0, 0);

        const endDate = new Date(date);
        endDate.setHours(endTime.getHours(), endTime.getMinutes(), 0, 0);

        const payload = {
            teamId: 32,
            creatorId: 123,
            title,
            startTime: startDate.getTime(), // ✅ 예: 1721623200000
            endTime: endDate.getTime(),     // ✅ 예: 1721626800000
        };

        console.log("회의 생성 데이터:", payload);
        // axios.post("/api/meetings", payload)

        onClose();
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
