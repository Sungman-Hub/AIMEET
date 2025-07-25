import WhiteBoard from "../icon/whiteboard_icon";
import NoWhiteBoard from "../icon/no_whiteboard_icon";
import Screen from "../asse/screen_icon";
import NoScreen from "../icon/no_screen_icon";
import Mic from "../icon/mic_icon";
import NoMic from "../icon/no_mic_icon";
import Video from "../icon/video_icon";
import NoVideo from "../icon/no_video_icon";

const MeettingTools = () => {
  // const on_mic = true;
  // const on_video = true;
  // const on_whiteboard = true;
  // const on_screen = true;

  return (
    <>
      <img src={WhiteBoard} alt="whiteboard 사용"></img>
      <img src={NoWhiteBoard} alt="whiteboard 사용안함"></img>
      <img src={Mic} alt="whiteboard 사용"></img>
      <img src={NoMic} alt="whiteboard 사용"></img>
      <img src={Screen} alt="whiteboard 사용"></img>
      <img src={NoScreen} alt="whiteboard 사용"></img>
      <img src={Video} alt="whiteboard 사용"></img>
      <img src={NoVideo} alt="whiteboard 사용"></img>
    </>
  );
};
