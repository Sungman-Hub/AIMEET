// components/TeamCreateModal.jsx
import React, { useState } from "react";
import Modal from "@/components/Modal";
import TextField from "@/components/TextField";
import Textarea from "@/components/TextArea";
import Select from "@/components/Select";
import { Button } from "@/components/Button";
import Logo from "@/assets/icon/logo_purple.svg";

const TeamCreateModal = ({ isOpen, onClose }) => {
    // form 상태
    const [form, setForm] = useState({
        name: "",
        category: "",
        description: "",
        profileImage: null,
    });

    // 입력 핸들러
    const handleChange = (field, value) =>
        setForm((prev) => ({ ...prev, [field]: value }));

    // 파일 업로드
    const handleFile = (e) => handleChange("profileImage", e.target.files[0]);

    // 3개 필드가 모두 채워졌는지
    const isFilled =
        form.name.trim() && form.category && form.description.trim();

    if (!isOpen) return null;

    return (
        <Modal
            title={
                <div className="flex flex-col items-center mb-8">
                    {/* <img src={Logo} alt="logo" className="w-[200px] h-[130px]" /> */}
                    <span className="mt-2 text-xl font-bold">팀 생성</span>
                </div>
            }
            onClose={onClose}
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
                <Select
                    label="카테고리"
                    value={form.category}
                    onValueChange={(v) => handleChange("category", v)}
                    placeholder="카테고리를 선택하세요"
                    options={[
                        { value: "sports", label: "스포츠" },
                        { value: "study", label: "스터디" },
                        { value: "game", label: "게임" },
                        { value: "music", label: "음악" },
                    ]}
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
                    onClick={() => {
                        if (!isFilled) return;
                        // TODO: API 호출
                        console.log("팀 생성 요청", form);
                        onClose();
                    }}
                >
                    팀 생성
                </Button>
            </div>
        </Modal>
    );
};

export default TeamCreateModal;
