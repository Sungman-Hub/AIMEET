// components/RegisterModal.jsx
import React, { useState } from "react";
import Modal from "@/components/Modal";
import TextField from "@/components/TextField";
import Select from "@/components/Select";
import { Button } from "@/components/Button";
import Logo from "@/assets/icon/logo_purple.svg";
import { useAuth } from "../contexts/AuthContext";
import axios from "@/apis/axiosInstance";
import { useNavigate } from "react-router-dom";

const RegisterModal = ({ isOpen, onClose }) => {
    const [step, setStep] = useState(1);
    const [error, setError] = useState("");
    const { login } = useAuth();
    const navigate = useNavigate();
    const [nickStatus, setNickStatus] = useState(null);
    const [loading, setLoading] = useState(false);        // 닉네임 중복 확인 로딩
    const [submitting, setSubmitting] = useState(false);  // 최종 회원가입 로딩
    const [form, setForm] = useState({
        nickname: "",
        gender: "",
        birthYear: "",
        birthMonth: "",
        birthDay: "",
        profileImage: null,
    });

    function getDaysInMonth(year, month) {
        // month: 1 ~ 12
        return new Date(year, month, 0).getDate();
    }

    /* ---------------- 공통 유틸 ---------------- */
    const handleChange = (field, value) => {
        setForm((prev) => ({ ...prev, [field]: value }));
    };

    const isNicknameValid = form.nickname.trim().length > 0;

    /* ---------------- 닉네임 중복 확인 ---------------- */
    const handleNicknameChange = (e) => {
        const value = e.target.value;
        handleChange("nickname", value);

        setNickStatus(null);
        setError("");
        if (step !== 1) setStep(1);
    };

    const handleNicknameCheck = async () => {
        if (!isNicknameValid) {
            setError("닉네임을 입력하세요.");
            return;
        }
        setError("");
        setLoading(true);
        setNickStatus(null);

        try {
            const res = await axios.get(
                `/users/check-nickname?nickname=${encodeURIComponent(form.nickname)}`,
                { meta: { authRequired: false } }
            );

            if (res.data?.available) {
                setNickStatus("ok");
                setStep(2);
            } else {
                setNickStatus("dup");
                setError("이미 사용 중인 닉네임입니다.");
            }
        } catch (e) {
            console.error(e);
            setNickStatus("error");
            setError("확인 중 오류가 발생했습니다.");
        } finally {
            setLoading(false);
        }
    };

    /* ---------------- 파일 선택 ---------------- */
    const handleFileChange = (e) => {
        handleChange("profileImage", e.target.files[0]);
    };

    /* ---------------- 회원가입 제출 ---------------- */
    const handleSubmit = async () => {
        // 간단 유효성 체크
        if (
            !form.nickname ||
            !form.gender ||
            !form.birthYear ||
            !form.birthMonth ||
            !form.birthDay
        ) {
            setError("모든 필드를 입력해주세요.");
            return;
        }

        setError("");
        setSubmitting(true);

        try {
            /* 1) 로컬 스토리지에서 providerId, email 가져오기
                  (Google 로그인 시 저장해둔다고 가정) */
            const providerId = localStorage.getItem("providerId");
            const email = localStorage.getItem("email");

            if (!providerId || !email) {
                throw new Error("로그인 정보가 없거나 만료되었습니다.");
            }

            /* 2) birth YYYY-MM-DD 문자열 생성 */
            const birth = `${form.birthYear}-${String(form.birthMonth).padStart(
                2,
                "0"
            )}-${String(form.birthDay).padStart(2, "0")}`;

            const fd = new FormData();

            const userJson = JSON.stringify({
                providerId,
                email,
                nickname: form.nickname,
                gender: form.gender,
                birth,
            });
            fd.append("user", new Blob([userJson], { type: "application/json" }));

            if (form.profileImage) fd.append("profileImage", form.profileImage);

            /* 4) API 호출 */
            const res = await axios.post("/auth/signup", fd, {
                headers: { "Content-Type": "multipart/form-data" },
                meta: { authRequired: false },
            });

            console.log("회원가입 완료:", res.data);
            // TODO: accessToken 저장, 페이지 이동 등 원하는 후처리
            login(res.data.accessToken, res.data.user.userId);
            navigate("/");

            // 성공 후 모달 닫기
            onClose?.();
        } catch (e) {
            console.error(e);
            setError(
                e.response?.data?.message ||
                e.message ||
                "회원가입 중 오류가 발생했습니다."
            );
        } finally {
            setSubmitting(false);
        }
    };

    /* 모달이 닫혀 있으면 렌더링하지 않음 */
    if (!isOpen) return null;

    return (
        <Modal
            title={
                <div className="flex flex-col items-center mb-12">
                    {/* <img src={Logo} alt="logo" className="w-[200px] h-[130px]" /> */}
                    <span className="mt-2 text-xl font-bold">회원가입</span>
                </div>
            }
            onClose={onClose}
        >
            <div className="flex flex-col gap-4">
                {/* --------- STEP 1: 닉네임 --------- */}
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
                                    onChange={handleNicknameChange}
                                    className="w-full"
                                />
                            </div>

                            <Button
                                size="sm"
                                variant={isNicknameValid ? "lavender" : "gray"}
                                disabled={loading || !isNicknameValid}
                                className="shrink-0 mt-1 h-[44px] px-4 whitespace-nowrap"
                                onClick={handleNicknameCheck}
                            >
                                {loading ? "확인 중…" : "중복 확인"}
                            </Button>
                        </div>
                        {nickStatus === "ok" && (
                            <p className="mt-1 text-sm text-green-600">
                                사용 가능한 닉네임입니다 ✓
                            </p>
                        )}
                        {error && <p className="mt-1 text-sm text-red-500">{error}</p>}
                    </div>
                )}

                {/* --------- STEP 2: 성별 --------- */}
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
                                { label: "남성", value: "MALE" },
                                { label: "여성", value: "FEMALE" },
                            ]}
                            placeholder="성별을 선택하세요"
                        />
                    </div>
                )}

                {/* --------- STEP 3: 생년월일 --------- */}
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
                                options={Array.from({ length: 150 }, (_, i) => {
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
                                options={
                                    form.birthYear && form.birthMonth
                                        ? Array.from(
                                            { length: getDaysInMonth(form.birthYear, form.birthMonth) },
                                            (_, i) => ({
                                                label: `${i + 1}일`,
                                                value: i + 1,
                                            })
                                        )
                                        : []
                                }
                                placeholder="일"
                            />
                        </div>
                    </div>
                )}

                {/* --------- STEP 4: 프로필 사진 --------- */}
                {step >= 4 && (
                    <div className="flex flex-col gap-1">
                        <label className="text-sm text-[#6B6B6B] font-medium">
                            프로필 사진
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer text-sm text-[#6B6B6B] border border-[#C9BFFB] rounded-md px-3 py-2 w-fit hover:bg-[#f6f4ff]">
                            <span className="text-[#6B6B6B]">파일 선택</span>
                            <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={handleFileChange}
                            />
                            {form.profileImage && (
                                <span className="text-[#444]">{form.profileImage.name}</span>
                            )}
                        </label>
                    </div>
                )}

                {/* --------- 제출 버튼 --------- */}
                {step === 4 && (
                    <Button
                        variant="lavender"
                        className="w-full mt-4"
                        onClick={handleSubmit}
                        disabled={submitting}
                    >
                        {submitting ? "가입 중…" : "회원 가입"}
                    </Button>
                )}
            </div>
        </Modal>
    );
};

export default RegisterModal;
