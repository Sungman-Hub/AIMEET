import Modal from "@/components/Modal";
import { Button } from "@/components/Button";
import axios from "../apis/axiosInstance";
import defaultProfile from "@/assets/icon/logo_purple.svg";

const TeamInfoModal = ({ open, onClose, team }) => {
    if (!open || !team) return null;

    const {
        teamId,
        profileImage,
        name,
        leaderNickname,
        category,
        description,
    } = team;

    const handleJoin = async () => {
        try {
            await axios.post("/team-members", { teamId });      // body: { teamId }
            alert("참여 요청이 전송되었습니다!");
            onClose();
        } catch (e) {
            console.error(e);
            alert("요청 중 오류가 발생했습니다.");
        }
    };

    return (
        <Modal onClose={onClose}>
            {/* 상단 */}
            <div className="flex gap-8">
                {/* 썸네일 */}
                <img
                    src={profileImage || defaultProfile}
                    // alt={`${name} thumbnail`}
                    onError={(e) => { e.currentTarget.src = defaultProfile; }}
                    className="w-[160px] h-[160px] object-cover rounded-md"
                />

                {/* 정보 */}
                <div className="flex flex-col gap-4 flex-1">
                    <div>
                        <p className="text-sm text-gray-500">팀명</p>
                        <p className="text-lg font-semibold">{name}</p>
                    </div>

                    <div>
                        <p className="text-sm text-gray-500">팀장</p>
                        <p className="text-base">{leaderNickname}</p>
                    </div>

                    <div>
                        <p className="text-sm text-gray-500">소개</p>
                        <p className="text-base whitespace-pre-line">{description}</p>
                    </div>
                </div>
            </div>

            <div className="mt-8">
                <p className="mb-2 text-sm font-medium text-gray-600">카테고리</p>

                {/* 단일 뱃지 */}
                <span className="px-3 py-1 rounded-full bg-[#F3F0FF] text-sm text-[#6842ff]">
                    #{category}
                </span>
            </div>


            {/* 하단 버튼 */}
            <div className="flex justify-end mt-10">
                <Button variant="lavender" className="w-32" onClick={handleJoin}>
                    참여 요청
                </Button>
            </div>
        </Modal>
    );
};

export default TeamInfoModal;
