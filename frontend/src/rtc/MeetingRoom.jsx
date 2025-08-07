// src/components/MeetingRoom.jsx
import React, { useEffect } from "react";
import useGroupCall from "./useGroupCall";
import ParticipantView from "./ParticipantView";

/**
 * 화상회의 방 전체 컴포넌트
 */
const MeetingRoom = ({ token, myName, roomName }) => {
  const {
    participants,
    micOn,
    joinRoom,
    leaveRoom,
    toggleMic,
  } = useGroupCall(token, myName, roomName);

  useEffect(() => {
    joinRoom();
  }, [joinRoom]);

  return (
    <div className="meeting-room" style={{ padding: "2rem" }}>
      <h2 className="room-title" style={{ fontSize: "1.5rem", fontWeight: "bold" }}>
        ROOM {roomName}
      </h2>

      {/* 참가자 목록 */}
      <div
        id="participants"
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "16px",
          marginTop: "1.5rem",
        }}
      >
        {Object.entries(participants).map(([name, participant]) => (
          <ParticipantView
            key={name}
            name={name}
            isLocal={name === myName}
            participant={participant}
          />
        ))}
      </div>

      {/* 버튼 영역 */}
      <div style={{ marginTop: "2rem", display: "flex", gap: "1rem" }}>
        <button
          onClick={toggleMic}
          style={{
            padding: "0.5rem 1rem",
            backgroundColor: micOn ? "#6ca0dc" : "#bbb",
            color: "white",
            border: "none",
            borderRadius: "4px",
            cursor: "pointer",
          }}
        >
          {micOn ? "Mic On" : "Mic Off"}
        </button>
        <button
          onClick={leaveRoom}
          style={{
            padding: "0.5rem 1rem",
            backgroundColor: "tomato",
            color: "white",
            border: "none",
            borderRadius: "4px",
            cursor: "pointer",
          }}
        >
          Leave Room
        </button>
      </div>
    </div>
  );
};

export default MeetingRoom;
