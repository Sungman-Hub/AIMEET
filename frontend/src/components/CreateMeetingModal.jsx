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
        // TODO: API 호출 등 처리
        console.log("회의 생성 데이터:", form);
        onClose(); // 모달 닫기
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
