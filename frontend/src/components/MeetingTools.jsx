import Mic       from "@/assets/icon/mic_icon.svg";
import NoMic     from "@/assets/icon/no_mic_icon.svg";
import Camera    from "@/assets/icon/camera_icon.svg";
import NoCamera  from "@/assets/icon/no_camera_icon.svg";
import Screen    from "@/assets/icon/screen_icon.svg";
import NoScreen  from "@/assets/icon/no_screen_icon.svg";
import WhiteBoard     from "@/assets/icon/whiteboard_icon.svg";
import NoWhiteBoard  from "@/assets/icon/no_whiteboard_icon.svg";

/**
 * 하단 툴바
 *
 * @param {boolean} micOn
 * @param {boolean} cameraOn
 * @param {boolean} sharing
 * @param {function} onToggleMic
 * @param {function} onToggleCamera
 * @param {function} onToggleScreen
 */
const MeetingTools = ({
    micOn,
    cameraOn,
    sharing,
    onToggleMic,
    onToggleCamera,
    onToggleScreen,
}) => (
    <div className="fixed bottom-8 left-1/2 -translate-x-1/2">
        <div className="flex justify-center items-center rounded-full bg-gray-800 w-[380px] gap-12 h-10">
            <img src={micOn ? Mic : NoMic}     alt="Mic"        className="w-6 h-6" onClick={onToggleMic} />
            <img src={cameraOn ? Camera : NoCamera} alt="Camera"     className="w-6 h-6" onClick={onToggleCamera} />
            <img src={sharing ? Screen : NoScreen} alt="Screen"     className="w-6 h-6" onClick={onToggleScreen} />
            <img src={WhiteBoard}  alt="Whiteboard" className="w-6 h-6 opacity-40" />
        </div>
    </div>
);

export default MeetingTools;
