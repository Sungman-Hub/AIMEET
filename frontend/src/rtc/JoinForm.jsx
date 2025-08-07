// src/components/JoinForm.jsx
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";

const JoinForm = ({ token }) => {
  const [myName, setMyName] = useState("");
  const [roomName, setRoomName] = useState("");
  const navigate = useNavigate();

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!myName || !roomName) {
      alert("이름과 방 이름을 모두 입력하세요.");
      return;
    }

    // 👉 MeetingRoom으로 이동, 정보 함께 전달
    navigate("/meeting/room", {
      state: {
        token,
        myName,
        roomName,
      },
    });
  };

  return (
    <div style={{ padding: "2rem", textAlign: "center" }}>
      <h1>Join a Room</h1>
      <form onSubmit={handleSubmit}>
        <input
          value={myName}
          onChange={(e) => setMyName(e.target.value)}
          placeholder="Username"
          style={{ padding: "0.5rem", width: "240px", marginBottom: "1rem" }}
        />
        <br />
        <input
          value={roomName}
          onChange={(e) => setRoomName(e.target.value)}
          placeholder="Room Name"
          style={{ padding: "0.5rem", width: "240px", marginBottom: "1rem" }}
        />
        <br />
        <button type="submit" style={{ padding: "0.5rem 1.5rem" }}>
          Join
        </button>
      </form>
    </div>
  );
};

export default JoinForm;
