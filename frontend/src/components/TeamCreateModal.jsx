// components/TeamCreateModal.jsx
import React, { useState, useEffect } from "react";
import Modal from "@/components/Modal";
import TextField from "@/components/TextField";
import Textarea from "@/components/TextArea";
import Select from "@/components/Select";
import { Button } from "@/components/Button";
import axios from "@/apis/axiosInstance";

/* ★ 초기 상태 분리 */
const initialForm = {
    name: "",
    category: "",
    description: "",
    profileImage: null,
    maxMembers: 10,
};

const TeamCreateModal = ({ isOpen, onClose }) => {
    // form 상태
    const [form, setForm] = useState(initialForm);

    // 입력 핸들러
    const handleChange = (field, value) =>
        setForm((prev) => ({ ...prev, [field]: value }));

    // 파일 업로드
    const handleFile = (e) => handleChange("profileImage", e.target.files[0]);

    // 필수 값 체크
    const isFilled =
        form.name.trim() && form.category && form.description.trim();

    /* ★ 모달이 닫힐 때 상태 초기화 */
    useEffect(() => {
        if (!isOpen) setForm(initialForm);
    }, [isOpen]);

    /* 팀 생성 API 호출 */
    const handleCreateTeam = async () => {
        if (!isFilled) return;

        try {
            /* 1) 파일 없는 경우 → JSON */
            if (!form.profileImage) {
                const payload = {
                    name: form.name,
                    category: form.category,
                    description: form.description,
                    maxMembers: Number(form.maxMembers),
                };
                await axios.post("/teams", payload);
            }
            /* 2) 파일 있는 경우 → FormData */
            else {
                const fd = new FormData();
                fd.append("name", form.name);
                fd.append("category", form.category);
                fd.append("description", form.description);
                fd.append("maxMembers", Number(form.maxMembers));
                fd.append("profileImage", form.profileImage);

                await axios.post("/teams", fd); // Content-Type 자동
            }

            /* ★ 성공 후 상태 초기화 & 모달 닫기 */
            setForm(initialForm);
            onClose();
        } catch (err) {
            console.error("팀 생성 실패:", err.response?.data || err.message);
        }
    };

    if (!isOpen) return null;

    return (
        <Modal
            title={
                <div className="flex flex-col items-center mb-8">
                    <span className="mt-2 text-xl font-bold">팀 생성</span>
                </div>
            }
            onClose={() => {
                setForm(initialForm); // 수동 닫기 시도에도 초기화
                onClose();
            }}
        >
            <div className="flex flex-col gap-5">
                {/* 팀 이름 */}
                <TextField
                    label="팀 이름"
                    placeholder="팀 이름을 입력하세요"
                    value={form.name}
                    onChange={(e) => handleChange("name", e.target.value)}
                />

                {/* 카테고리 */}
                <label className="h-1 text-sm font-medium text-[#6B6B6B]">
                    카테고리
                </label>
                <Select
                    value={form.category}
                    onValueChange={(v) => handleChange("category", v)}
                    placeholder="카테고리를 선택하세요"
                    options={[
                        { value: "SELF-DEV", label: "자기계발" },
                        { value: "HOBBY", label: "취미" },
                        { value: "BUSINESS", label: "비즈니스" },
                        { value: "SOCIAL", label: "사교모임" },
                    ]}
                />

                {/* 최대 인원 */}
                <TextField
                    label="최대 인원 (2~10명)"
                    type="number"
                    min={2}
                    max={10}
                    value={form.maxMembers}
                    onChange={(e) => handleChange("maxMembers", e.target.value)}
                />

                {/* 팀 설명 */}
                <Textarea
                    label="팀 설명"
                    placeholder="팀에 대해 소개해주세요"
                    value={form.description}
                    onChange={(e) => handleChange("description", e.target.value)}
                    className="resize-none h-28"
                />

                {/* 프로필 사진 */}
                <div className="flex flex-col gap-1">
                    <label className="text-sm font-medium text-[#6B6B6B]">
                        팀 프로필 사진
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer text-sm border border-[#C9BFFB] rounded-md px-3 py-2 w-fit hover:bg-[#f6f4ff]">
                        <span className="text-[#6B6B6B]">파일 선택</span>
                        <input
                            type="file"
                            accept=".jpg,.jpeg,.png"
                            className="hidden"
                            onChange={handleFile}
                        />
                        {form.profileImage && (
                            <span className="text-[#444]">{form.profileImage.name}</span>
                        )}
                    </label>
                </div>

                {/* 제출 버튼 */}
                <Button
                    variant={isFilled ? "lavender" : "gray"}
                    disabled={!isFilled}
                    className="w-full mt-2"
                    onClick={handleCreateTeam}
                >
                    팀 생성
                </Button>
            </div>
        </Modal>
    );
};

export default TeamCreateModal;
