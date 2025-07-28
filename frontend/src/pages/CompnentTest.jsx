import { Button } from "@/components/Button";
import MeetingTools from "@/components/MeetingTools";
import PlusButton from "../components/PlusButton";
import TextField from "../components/TextField";
import Select from "../components/Select";
import DateSelect from "../components/DateSelect";
import { useState } from "react";

export default function ComponentTest() {
    const [selected, setSelected] = useState("");
    const [date, setDate] = useState(null);

    const dateOptions = [
        { value: "2025-07-28", label: "2025년 7월 28일" },
        { value: "2025-07-29", label: "2025년 7월 29일" },
        { value: "2025-07-30", label: "2025년 7월 30일" },
    ];
    return (
        <div className="flex flex-col justify-center items-center h-screen">
            <h1 className="text-3xl font-black">🏠 Home Page</h1>
            <div className="font-bold text-2xl">
                커스텀 폰트 적용 확인 ✨
            </div>
            <Button variant="lavender">버튼</Button>
            <PlusButton />
            <br />
            <TextField
                label="테스트"
                placeholder="테스트"
                className="w-[400px] h-[300px]"
            />
            <br />
            <div className="max-w-md mx-auto mt-10">
                <label className="block text-sm text-[#6B6B6B] font-medium mb-1">회의 날짜</label>
                <Select
                    value={selected}
                    onValueChange={setSelected}
                    options={dateOptions}
                    placeholder="회의 날짜를 선택하세요"
                    className="w-[400px]"
                />
            </div>
            <br />
            <div className="max-w-md mx-auto mt-10">
                <label className="block text-sm text-[#6B6B6B] font-medium mb-1">회의 날짜</label>
                <DateSelect
                    value={date}
                    onChange={setDate}
                    placeholder="오늘부터 2주 이내"
                />
            </div>
            <MeetingTools />
        </div>
    );
}