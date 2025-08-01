// components/MeetingCreateForm.jsx
import React, { useState, useMemo } from "react";
import TextArea from "@/components/TextArea";
import Select from "@/components/Select";
import DateSelect from "@/components/DateSelect";
import TimeSelect from "@/components/TimeSelect";
import { Button } from "@/components/Button";

const MeetingCreateForm = ({ formData, onChange, onSubmit }) => {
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

    const isFormValid =
        formData.title &&
        formData.date &&
        formData.startTime &&
        formData.endTime &&
        !endTimeError;

    const handleClick = () => {
        if (isFormValid) {
            onSubmit();
        } else {
            setShowAlert(true);
        }
    };

    return (
        <div className="w-full bg-white rounded-xl flex flex-col gap-4">
            <TextArea
                label="회의 제목"
                placeholder="제목을 입력하세요"
                value={formData.title}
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
                <Button
                    variant={isFormValid ? "lavender" : "gray"}
                    onClick={handleClick}
                >
                    회의 생성
                </Button>
            </div>
        </div>
    );
};

export default MeetingCreateForm;
