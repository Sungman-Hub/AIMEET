import React from "react";
import { cn } from "@/lib/utils"; // class 병합 유틸

const TextField = ({ label, placeholder, value, onChange, className, ...props }) => {
    return (
        <div className="flex flex-col gap-1">
            <label className="text-sm text-[#6B6B6B] font-medium">{label}</label>
            <input
                type="text"
                value={value}
                onChange={onChange}
                placeholder={placeholder}
                className={cn(
                    "w-full px-4 py-3 border border-[#C9BFFB] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#A593E0]",
                    className
                )}
                {...props}
            />
        </div>
    );
};

export default TextField;
