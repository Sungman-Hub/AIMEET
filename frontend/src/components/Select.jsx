import * as React from "react";
import * as RadixSelect from "@radix-ui/react-select";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

const Select = ({
    value,
    onValueChange,
    label,
    options = [],
    placeholder = "선택하세요",
    className,
}) => {
    return (
        <RadixSelect.Root value={value} onValueChange={onValueChange}>
            <RadixSelect.Trigger
                className={cn(
                    "w-full px-4 py-3 border border-[#C9BFFB] rounded-lg text-sm text-left bg-white flex items-center justify-between gap-2 focus:outline-none focus:ring-2 focus:ring-[#A593E0]",
                    className
                )}
            >
                <RadixSelect.Value placeholder={placeholder} />
                <RadixSelect.Icon>
                    <ChevronDown className="w-4 h-4 text-[#9A83E4]" />
                </RadixSelect.Icon>
            </RadixSelect.Trigger>

            <RadixSelect.Portal>
                <RadixSelect.Content
                    position="popper"
                    align="start"
                    className={cn(
                        "w-[--radix-select-trigger-width] mt-0.5 bg-white rounded-md border border-[#C9BFFB] shadow-lg overflow-hidden z-[1400]"
                    )}
                >

                    <RadixSelect.Viewport
                        className="p-1 max-h-48 overflow-y-auto" // ✅ 높이 제한 + 스크롤 추가
                    >
                        {options.map((opt) => (
                            <RadixSelect.Item
                                key={opt.value}
                                value={opt.value}
                                className="px-4 py-2 text-sm rounded-md cursor-pointer hover:bg-[#f3f0ff] data-[state=checked]:bg-[#E7E2FD] data-[state=checked]:font-semibold"
                            >
                                <RadixSelect.ItemText>{opt.label}</RadixSelect.ItemText>
                                <RadixSelect.ItemIndicator className="absolute right-4">
                                    <Check className="w-4 h-4 text-[#A593E0]" />
                                </RadixSelect.ItemIndicator>
                            </RadixSelect.Item>
                        ))}
                    </RadixSelect.Viewport>
                </RadixSelect.Content>
            </RadixSelect.Portal>
        </RadixSelect.Root>
    );
};

export default Select;
