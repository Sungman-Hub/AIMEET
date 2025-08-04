import { Button } from "@/components/Button";
import MeetingTools from "@/components/MeetingTools";
import PlusButton from "../components/PlusButton";
import TextArea from "../components/TextArea";
import Select from "../components/Select";
import DateSelect from "../components/DateSelect";
import TimeSelect from "../components/TimeSelect";
import CreateMeetingModal from "../components/CreateMeetingModal";
import RegisterStepModal from "../components/RegisterStepModal";
import TeamCreateModal from "../components/TeamCreateModal";
import Google from "../components/Googletest";
import MeetingCalendar from "../components/Calender";
import axios from "@/apis/axiosInstance";
import { useState, useEffect } from "react";

export default function ComponentTest() {
    const [selected, setSelected] = useState("");
    const [date, setDate] = useState(null);
    const [startTime, setStartTime] = useState(null);

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isRegisterOpen, setIsRegisterOpen] = useState(false);
    const [isTeamOpen, setIsTeamOpen] = useState(false);
    const [meetings, setMeetings] = useState([]);

    // 1) fetchMeetings 함수 정의
    const fetchMeetings = () => {
        const teamId = Number(localStorage.getItem("teamId"));
        if (!teamId) return;

        axios
            .get(`/teams/${teamId}/meetings`)
            .then((res) => {
                const mapped = res.data.map((m) => ({
                    id: m.meetingId,
                    title: m.title,
                    start: new Date(m.startTime).getTime(),
                }));
                setMeetings(mapped);
            })
            .catch((err) => console.error("미팅 불러오기 실패:", err));
    };

    // 2) 마운트 시 한 번 실행
    useEffect(fetchMeetings, []);


    const dateOptions = [
        { value: "2025-07-28", label: "2025년 7월 28일" },
        { value: "2025-07-29", label: "2025년 7월 29일" },
        { value: "2025-07-30", label: "2025년 7월 30일" },
    ];

    const dummyMeetings = [
        { "id": 1, "title": "데모1", "start": 1753898400000 },
        { "id": 2, "title": "데모2", "start": 1753898400000 },
        { "id": 3, "title": "데모3", "start": 1753898400000 },
        { "id": 4, "title": "데모4", "start": 1753898400000 },
    ];

    const handleSubmit = () => {
        const response = axios.get("/users/check-nickname?nickname=junhee");
        const data = response.then((response) => { return response })
        console.log(data);
        axios.get("/users/check-nickname?nickname=junhee").then(
            (response) => {
                console.log(response.data)
            }
        )

    };

    const handleSubmit2 = () => {
        const response = axios({
            method: "GET",
            url: '/users/check-nickname?nickname=junhee'
        })
        console.log(response.data);
    }

    return (
        <div className="flex flex-col justify-center items-center h-screen">
            <Button variant="lavender" onClick={() => handleSubmit()}>선택 가능한 버튼</Button>
            <br />
            <div className="max-w-md mx-auto mt-10">
                {/* <label className="block text-sm text-[#6B6B6B] font-medium mb-1">회의 시작 시간</label> */}
                <TimeSelect
                    value={startTime}
                    onChange={setStartTime}
                    placeholder="시간을 선택하세요"
                    className="w-[175px]"
                    label="회의 시간"
                />
            </div>
            <br />
            <Button onClick={() => handleSubmit2()} variant="gray">선택 못하는 버튼</Button>
            <br />
            <PlusButton onClick={() => setIsRegisterOpen(true)} />
            <br />
            <PlusButton onClick={() => setIsTeamOpen(true)} />
            <br />
            <TextArea
                label="테스트"
                placeholder="테스트"
                className="w-[400px] h-[300px]"
            />
            <br />
            <MeetingCalendar
                meetings={meetings}
                onDateSelect={(d) => console.log('선택한 날짜 →', d)}
                onCreated={fetchMeetings}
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
            <br />
            <Google />
            <RegisterStepModal isOpen={isRegisterOpen} onClose={() => setIsRegisterOpen(false)} />
            <TeamCreateModal isOpen={isTeamOpen} onClose={() => setIsTeamOpen(false)} />
        </div>
    );
}
