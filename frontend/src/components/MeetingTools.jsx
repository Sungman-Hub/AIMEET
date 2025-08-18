// src/components/MeetingTools.jsx
import Mic from "@/assets/icon/mic_icon.svg";
import NoMic from "@/assets/icon/no_mic_icon.svg";
import Camera from "@/assets/icon/camera_icon.svg";
import NoCamera from "@/assets/icon/no_camera_icon.svg";
import Screen from "@/assets/icon/screen_icon.svg";
import NoScreen from "@/assets/icon/no_screen_icon.svg";
import Exit from "@/assets/icon/exit.svg";
import { useState } from "react";

const MeetingTools = ({ sharing, setSharing, onMic, setOnMic, onCamera, setOnCamera, onExit }) => {
  const [onWhiteBoard] = useState(true); // 더 이상 안 씀. 필요 없으면 제거해도 됨.

  const handleMic = () => setOnMic(!onMic);
  const handleCamera = () => setOnCamera(!onCamera);
  const handleScreen = () => setSharing(!sharing);

  return (
    <div className="fixed bottom-8 left-1/2 -translate-x-1/2 ">
      <div className="flex justify-center items-center rounded-full bg-gray-800 w-[350px] gap-12 h-10">
        <img src={onMic ? Mic : NoMic} alt="Mic" className="w-6 h-6 cursor-pointer" onClick={handleMic} title="마이크" />
        <img src={onCamera ? Camera : NoCamera} alt="Camera" className="w-6 h-6 cursor-pointer" onClick={handleCamera} title="카메라" />
        <img src={sharing ? Screen : NoScreen} alt="Screen Share" className="w-6 h-6 cursor-pointer" onClick={handleScreen} title="화면 공유" />
        {/* ⬇️ Exit 버튼 */}
        <img src={Exit} alt="Exit" className="w-6 h-6 cursor-pointer" onClick={onExit} title="나가기" />
      </div>
    </div>
  );
};

export default MeetingTools;
