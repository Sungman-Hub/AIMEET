import React, { forwardRef } from "react";
import DatePicker from "react-datepicker";
import { format } from "date-fns";
import { ko } from "date-fns/locale";
import "react-datepicker/dist/react-datepicker.css";
import { Clock, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

const TimeTrigger = forwardRef(({ value, onClick, placeholder }, ref) => (
    <button
        onClick={onClick}
        ref={ref}
        className={cn(
            "w-full px-4 py-3 border border-[#C9BFFB] rounded-lg text-sm text-left bg-white flex items-center justify-between gap-2 focus:outline-none focus:ring-2 focus:ring-[#A593E0]"
        )}
    >
        <span className={value ? "text-black" : "text-gray-400"}>
            {value || placeholder || "시간을 선택하세요"}
        </span>
        <div className="flex items-center gap-1">
            <Clock className="w-4 h-4 text-[#9A83E4]" />
            {/* <ChevronDown className="w-4 h-4 text-[#9A83E4]" /> */}
        </div>
    </button>
));
TimeTrigger.displayName = "TimeTrigger";

const TimeSelect = ({ label, value, onChange, placeholder = "시간 선택", className }) => {
    const now = new Date();
    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    return (
        <div className="flex flex-col gap-1">
            <label className="text-sm text-[#6B6B6B] font-medium">{label}</label>
            <DatePicker
                selected={value}
                onChange={onChange}
                showTimeSelect
                showTimeSelectOnly
                timeIntervals={30}
                timeCaption="시간"
                minTime={now}
                maxTime={endOfDay}
                dateFormat="HH:mm"
                locale={ko}
                customInput={
                    <TimeTrigger
                        value={value ? format(value, "HH:mm") : ""}
                        placeholder={placeholder}
                    />
                }
                className={className}
            />
            </div>
    );
};

export default TimeSelect;
