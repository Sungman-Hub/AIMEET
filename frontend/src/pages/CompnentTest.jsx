import { Button } from "@/components/Button";
import MeetingTools from "@/components/MeetingTools";
import PlusButton from "../components/PlusButton";

export default function ComponentTest() {
    return (
        <div className="flex justify-center items-center h-screen">
            <h1 className="text-3xl font-black">🏠 Home Page</h1>
            <div className="font-bold text-2xl">
                커스텀 폰트 적용 확인 ✨
            </div>
            <Button variant="lavender">버튼</Button>
            <PlusButton/>
            <MeetingTools />
        </div>
    );
}