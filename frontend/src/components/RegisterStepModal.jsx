// components/RegisterModal.jsx
import React, { useState } from "react";
import Modal from "@/components/Modal";
import TextField from "@/components/TextField";
import Select from "@/components/Select";
import { Button } from "@/components/Button";
import Logo from "@/assets/icon/logo_purple.svg"

const RegisterModal = ({ isOpen, onClose }) => {
    const [step, setStep] = useState(1);
    const [error, setError] = useState("");
    const [form, setForm] = useState({
        nickname: "",
        gender: "",
        birthYear: "",
        birthMonth: "",
        birthDay: "",
        profileImage: null,
    });

    const handleChange = (field, value) => {
        setForm((prev) => ({ ...prev, [field]: value }));
    };

    const isNicknameValid = form.nickname.trim().length > 0;

    const handleNicknameCheck = () => {
        if (!isNicknameValid) {
            setError("닉네임을 입력하세요");
            return;
        }
        setError("");
        // TODO: 닉네임 중복 확인 API
        setStep(2);
    };

    const handleFileChange = (e) => {
        handleChange("profileImage", e.target.files[0]);
    };

    if (!isOpen) return null;

    return (
        <Modal title={
            <div className="flex flex-col items-center mb-12">
                <img src={Logo} alt="logo" className="w-[200px] h-[130px]" />
                <span className="mt-2 text-xl font-bold">회원가입</span>
            </div>
        } onClose={onClose}>
            <div className="flex flex-col gap-4">
                {step >= 1 && (
                    <div className="w-full">
                        <label className="block mb-1 text-sm font-medium text-[#6B6B6B]">
                            닉네임
                        </label>

                        <div className="flex gap-2 items-center">
                            <div className="flex-1">
                                <TextField
                                    placeholder="닉네임을 입력하세요"
                                    value={form.nickname}
                                    onChange={(e) => handleChange("nickname", e.target.value)}
                                    className="w-full"
                                />
                            </div>

                            <Button
                                size="sm"
                                variant={isNicknameValid ? "lavender" : "gray"}
                                className="shrink-0 mt-1 h-[44px] px-4 whitespace-nowrap"
                                onClick={handleNicknameCheck}
                            >
                                중복 확인
                            </Button>
                        </div>

                        {error && <p className="mt-1 text-sm text-red-500">{error}</p>}
                    </div>

                )}

                {step >= 2 && (
                    <div className="w-full">
                        <label className="block mb-1 text-sm font-medium text-[#6B6B6B]">
                            성별
                        </label>
                        <Select
                            label="성별"
                            value={form.gender}
                            onValueChange={(v) => {
                                handleChange("gender", v);
                                setStep(3);
                            }}
                            options={[
                                { label: "남성", value: "male" },
                                { label: "여성", value: "female" },
                            ]}
                            placeholder="성별을 선택하세요"
                        />
                    </div>
                )}

                {step >= 3 && (
                    <div className="w-full">
                        <label className="block mb-1 text-sm font-medium text-[#6B6B6B]">
                            생년월일
                        </label>
                        <div className="flex gap-2">
                            <Select
                                label="생년"
                                value={form.birthYear}
                                onValueChange={(v) => handleChange("birthYear", v)}
                                options={Array.from({ length: 100 }, (_, i) => {
                                    const year = 2025 - i;
                                    return { label: `${year}년`, value: year };
                                })}
                                placeholder="년"
                            />
                            <Select
                                label="월"
                                value={form.birthMonth}
                                onValueChange={(v) => handleChange("birthMonth", v)}
                                options={Array.from({ length: 12 }, (_, i) => ({
                                    label: `${i + 1}월`,
                                    value: i + 1,
                                }))}
                                placeholder="월"
                            />
                            <Select
                                label="일"
                                value={form.birthDay}
                                onValueChange={(v) => {
                                    handleChange("birthDay", v);
                                    setStep(4);
                                }}
                                options={Array.from({ length: 31 }, (_, i) => ({
                                    label: `${i + 1}일`,
                                    value: i + 1,
                                }))}
                                placeholder="일"
                            />
                        </div>
                    </div>
                )}

                {step >= 4 && (
                    <div className="flex flex-col gap-1">
                        <label className="text-sm text-[#6B6B6B] font-medium">프로필 사진</label>
                        <label className="flex items-center gap-2 cursor-pointer text-sm text-[#6B6B6B] border border-[#C9BFFB] rounded-md px-3 py-2 w-fit hover:bg-[#f6f4ff]">
                            <span className="text-[#6B6B6B]">파일 선택</span>
                            <input type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
                            {form.profileImage && <span className="text-[#444]">{form.profileImage.name}</span>}
                        </label>
                    </div>
                )}

                {step === 4 && (
                    <Button variant="lavender" className="w-full mt-4">
                        회원 가입
                    </Button>
                )}
            </div>
        </Modal>
    );
};

export default RegisterModal;
