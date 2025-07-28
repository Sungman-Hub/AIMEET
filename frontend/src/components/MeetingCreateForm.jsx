import TextField from "@/components/TextField";
import Select from "@/components/Select";
import DateSelect from "@/components/DateSelect";
import TimeSelect from "@/components/TimeSelect";
import { Button } from "@/components/Button";

const MeetingCreateForm = ({ formData, onChange, onSubmit }) => {
    return (
        <div className="w-full p-6 bg-white rounded-xl border border-gray-200 flex flex-col gap-4 ">
            <TextField
                label="회의 제목"
                placeholder="제목을 입력하세요"
                value={formData.title}
                onChange={(e) => onChange("title", e.target.value)}
                className="resize-none"
            />
            <DateSelect
                value={formData.date}
                label="회의 날짜"
                onChange={(date) => onChange("date", date)}
                placeholder="회의 날짜를 선택하세요"
            />
            <div className="flex gap-3 items-center justify-center">
                <div className="w-1/2">
                    <TimeSelect
                        value={formData.startTime}
                        onChange={(time) => onChange("startTime", time)}
                        placeholder="시작 시간 선택"
                        label="회의 시작 시간"
                    />
                </div>
                <div className="w-1/2">
                    <TimeSelect
                        value={formData.endTime}
                        onChange={(time) => onChange("endTime", time)}
                        placeholder="종료 시간 선택"
                        label="회의 종료 시간"
                    />
                </div>
            </div>
            <div className="flex justify-end">
                <Button variant="lavender" onClick={onSubmit}>
                    회의 생성
                </Button>
            </div>
        </div>
    );
};

export default MeetingCreateForm;
