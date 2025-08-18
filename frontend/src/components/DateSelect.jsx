import React, { forwardRef } from "react";
import DatePicker from "react-datepicker";
import { format, addDays } from "date-fns";
import { ko } from "date-fns/locale";
import { ChevronDown } from "lucide-react";
import "react-datepicker/dist/react-datepicker.css";
import { Calendar as CalendarIcon } from "lucide-react";

import { cn } from "@/lib/utils";

const DateTrigger = forwardRef(({ value, onClick, placeholder }, ref) => (
    <button
        onClick={onClick}
        ref={ref}
        className={cn(
            "w-full px-4 py-3 border border-[#C9BFFB] rounded-lg text-sm text-left bg-white flex items-center justify-between gap-2 focus:outline-none focus:ring-2 focus:ring-[#A593E0]"
        )}
    >
        <span className={value ? "text-black" : "text-gray-400"}>
            {value || placeholder || "날짜를 선택하세요"}
        </span>
        <CalendarIcon className="w-4 h-4 text-[#9A83E4]" />
        {/* <ChevronDown className="w-4 h-4 text-[#9A83E4]" /> */}
    </button>
));
DateTrigger.displayName = "DateTrigger";

const DateSelect = ({ label, value, onChange, placeholder = "날짜 선택", className }) => {
    return (
        <div className="flex flex-col gap-1">
            <label className="text-sm text-[#6B6B6B] font-medium">{label}</label>
        <DatePicker
            selected={value}
            onChange={onChange}
            minDate={new Date()}
            maxDate={addDays(new Date(), 14)}
            dateFormat="yyyy-MM-dd"
            locale={ko}
            customInput={<DateTrigger placeholder={placeholder} />}
            className={className}
            popperPlacement="bottom-start"
            popperClassName="z-50"
        />
        </div>
    );
};

export default DateSelect;
