import React, { useState } from "react";
import TextField from "@/components/TextField";
import Select from "@/components/Select";
import DateSelect from "@/components/DateSelect";
import TimeSelect from "@/components/TimeSelect";
import { Button } from "@/components/Button";

const MeetingCreateForm = ({ formData, onChange, onSubmit }) => {
    const [endTimeError, setEndTimeError] = useState("");
    const [showAlert, setShowAlert] = useState(false);

    const handleStartTimeChange = (time) => {
        onChange("startTime", time);
        if (formData.endTime && time >= formData.endTime) {
            setEndTimeError("회의 종료 시간은 시작 시간보다 늦어야 합니다.");
        } else {
            setEndTimeError("");
        }
    };

    const handleEndTimeChange = (time) => {
        if (formData.startTime && time <= formData.startTime) {
            setEndTimeError("회의 종료 시간은 시작 시간보다 늦어야 합니다.");
        } else {
            setEndTimeError("");
        }
        onChange("endTime", time);
    };

    const isFormValid = formData.title && formData.date && formData.startTime && formData.endTime && !endTimeError;

    const handleClick = () => {
        if (isFormValid) {
            onSubmit();
        } else {
            setShowAlert(true);
        }
    };

    return (
        <div className="w-full p-6 bg-white rounded-xl border border-gray-200 flex flex-col gap-4">
            <TextField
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
                onChange={(date) => {
                    onChange("date", date);
                    setShowAlert(false);
                }}
                placeholder="회의 날짜를 선택하세요"
            />
            <div className="flex gap-3">
                <div className="w-1/2">
                    <TimeSelect
                        value={formData.startTime}
                        onChange={(time) => {
                            handleStartTimeChange(time);
                            setShowAlert(false);
                        }}
                        placeholder="시작 시간 선택"
                        label="회의 시작 시간"
                    />
                </div>
                <div className="w-1/2">
                    <TimeSelect
                        value={formData.endTime}
                        onChange={(time) => {
                            handleEndTimeChange(time);
                            setShowAlert(false);
                        }}
                        placeholder="종료 시간 선택"
                        label="회의 종료 시간"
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
