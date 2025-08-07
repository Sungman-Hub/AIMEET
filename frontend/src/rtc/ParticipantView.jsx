// src/components/ParticipantView.jsx
import React, { useEffect, useRef } from "react";

const ParticipantView = ({ name, isLocal = false, participant }) => {
  if (!participant) return null;

  const videoDomRef = useRef(null);
  const containerDomRef = useRef(null);

  useEffect(() => {
    // DOM 노드 전달
    participant.videoRef(videoDomRef.current);
    participant.containerRef(containerDomRef.current);

    // 연결 이후에 peer 생성
    if (isLocal) {
      participant.createSendPeer();
    } else {
      participant.createRecvPeer();
    }

    return () => {
      participant.dispose?.();
    };
  }, [participant, isLocal]);

  return (
    <div
      ref={containerDomRef}
      className={isLocal ? "participant main" : "participant"}
      onClick={participant.toggleMain}
    >
      <video
        ref={videoDomRef}
        autoPlay
        muted={isLocal}
        controls={false}
        style={{ width: "240px", height: "180px", background: "#000" }}
      />
      <span>{name}</span>
    </div>
  );
};

export default ParticipantView;
