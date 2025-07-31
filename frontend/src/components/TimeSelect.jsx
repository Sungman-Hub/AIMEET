// components/TimeSelect.jsx
import React, { forwardRef } from "react";
import DatePicker from "react-datepicker";
import { format } from "date-fns";
import { ko } from "date-fns/locale";
import "react-datepicker/dist/react-datepicker.css";
import { Clock } from "lucide-react";
import { cn } from "@/lib/utils";

const TimeTrigger = forwardRef(
    ({ value, onClick, placeholder, disabled }, ref) => (
        <button
            type="button"
            onClick={onClick}
            ref={ref}
            disabled={disabled}
            className={cn(
                "w-full px-4 py-3 border border-[#C9BFFB] rounded-lg text-sm text-left bg-white flex items-center justify-between gap-2 focus:outline-none focus:ring-2 focus:ring-[#A593E0]",
                disabled && "opacity-50 cursor-not-allowed"
            )}
        >
            <span className={value ? "text-black" : "text-gray-400"}>
                {value || placeholder || "시간을 선택하세요"}
            </span>
            <Clock className="w-4 h-4 text-[#9A83E4]" />
        </button>
    )
);
TimeTrigger.displayName = "TimeTrigger";

const TimeSelect = ({
    label,
    value,
    onChange,
    placeholder = "시간 선택",
    className,
    minTime: customMinTime,
    disabled = false,
}) => {
    // 하루의 시작/끝 시간 정의
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    // customMinTime이 주어지면 그것, 아니면 00:00
    const minTime = customMinTime ?? startOfDay;

    return (
        <div className="flex flex-col gap-1">
            {label && (
                <label className="text-sm text-[#6B6B6B] font-medium">{label}</label>
            )}
            <DatePicker
                selected={value}
                onChange={onChange}
                showTimeSelect
                showTimeSelectOnly
                timeIntervals={30}
                timeCaption="시간"
                minTime={minTime}
                maxTime={endOfDay}
                dateFormat="HH:mm"
                locale={ko}
                disabled={disabled}
                customInput={
                    <TimeTrigger
                        value={value ? format(value, "HH:mm") : ""}
                        placeholder={placeholder}
                        disabled={disabled}
                    />
                }
                className={className}
            />
        </div>
    );
};

export default TimeSelect;
