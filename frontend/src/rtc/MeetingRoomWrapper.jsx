// src/pages/MeetingRoomWrapper.jsx
import { useLocation, Navigate } from "react-router-dom";
import MeetingRoom from "./MeetingRoom";

const MeetingRoomWrapper = () => {
  const { state } = useLocation();

  if (!state?.token || !state?.myName || !state?.roomName) {
    return <Navigate to="/meeting/join" replace />;
  }

  return (
    <MeetingRoom
      token={state.token}
      myName={state.myName}
      roomName={state.roomName}
      creatorId={state.creatorId}
      title={state.title}
    />
  );
};

export default MeetingRoomWrapper;
