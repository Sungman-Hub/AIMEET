import Mic from "@/assets/icon/mic_icon.svg";
import NoMic from "@/assets/icon/no_mic_icon.svg";
import Camera from "@/assets/icon/camera_icon.svg";
import NoCamera from "@/assets/icon/no_camera_icon.svg";
import Screen from "@/assets/icon/screen_icon.svg";
import NoScreen from "@/assets/icon/no_screen_icon.svg";
import WhiteBoard from "@/assets/icon/whiteboard_icon.svg";
import NoWhiteBoard from "@/assets/icon/no_whiteboard_icon.svg";
import { useState } from "react";

const MeetingTools = () => {
  const [onMic, setOnMic] = useState(true);
  const [onCamera, setOnCamera] = useState(true);
  const [onScreen, setOnScreen] = useState(true);
  const [onWhiteBoard, setOnWhiteBoard] = useState(true);

  const handleMic = function () {
    setOnMic(!onMic);
    console.log("Mic 클릭");
  };

  const handleCamera = function () {
    setOnCamera(!onCamera);
    console.log("Camera 클릭");
  };

  const handleScreen = function () {
    setOnScreen(!onScreen);
    console.log("Screen 클릭");
  };

  const handleWhiteBoard = function () {
    setOnWhiteBoard(!onWhiteBoard);
    console.log("WhiteBoard 클릭");
  };
  return (
    <div className="fixed bottom-8 left-1/2 -translate-x-1/2 ">
      <div className="flex justify-center items-center rounded-full bg-gray-800 w-[350px] gap-12 h-10">
        <img
          src={onMic ? Mic : NoMic}
          alt="Mic"
          className="w-6 h-6"
          onClick={handleMic}
        />
        <img
          src={onCamera ? Camera : NoCamera}
          alt="Camera"
          className="w-6 h-6"
          onClick={handleCamera}
        />
        <img
          src={onScreen ? Screen : NoScreen}
          alt="Screen"
          className="w-6 h-6"
          onClick={handleScreen}
        />
        <img
          src={onWhiteBoard ? WhiteBoard : NoWhiteBoard}
          alt="Whiteboard"
          className="w-6 h-6"
          onClick={handleWhiteBoard}
        />
      </div>
    </div>
  );
};

export default MeetingTools;
