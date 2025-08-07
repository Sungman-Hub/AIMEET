// src/components/ParticipantView.jsx
import React, { useEffect, useRef } from "react";

const ParticipantView = ({ name, isLocal = false, participant }) => {
    if (!participant) return null;

    const videoDomRef = useRef(null);
    const containerDomRef = useRef(null);

    useEffect(() => {
        console.log(`[${name}] 🔌 ParticipantView mounted`);

        // ref 연결
        participant.videoRef(videoDomRef.current);
        participant.containerRef(containerDomRef.current);

        const waitForRefAndCreatePeer = (retry = 0) => {
            const videoReady = !!videoDomRef.current;
            if (!videoReady) {
                if (retry < 10) {
                    console.warn(`[${name}] ⏳ videoDomRef 연결 대기 중... ${retry + 1}회`);
                    setTimeout(() => waitForRefAndCreatePeer(retry + 1), 100);
                } else {
                    console.error(`[${name}] ❌ videoDomRef 연결 실패. createPeer 중단`);
                }
                return;
            }

            if (isLocal) {
                console.log(`[${name}] 🟢 createSendPeer 호출`);
                participant.createSendPeer();
            } else {
                console.log(`[${name}] 🟡 createRecvPeer 호출`);
                participant.createRecvPeer();
            }
        };

        waitForRefAndCreatePeer();

        return () => {
            console.log(`[${name}] 🧹 participant dispose`);
            participant.dispose?.();
        };
    }, [participant, isLocal, name]);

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
