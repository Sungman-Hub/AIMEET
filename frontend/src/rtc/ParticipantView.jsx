import React, { useEffect, useRef } from "react";

const ParticipantView = ({ name, isLocal = false, participant, small = false }) => {
    if (!participant) return null;

    const videoDomRef = useRef(null);
    const containerDomRef = useRef(null);

    useEffect(() => {
        participant.videoRef?.(videoDomRef.current);
        participant.containerRef?.(containerDomRef.current);

        const ensurePeer = (retry = 0) => {
            if (!videoDomRef.current) {
                if (retry < 10) return setTimeout(() => ensurePeer(retry + 1), 100);
                console.error(`[${name}] videoDom 연결 실패`);
                return;
            }
            isLocal ? participant.createSendPeer?.() : participant.createRecvPeer?.();
        };
        ensurePeer();

        return () => {
            participant.videoRef?.(null);
            participant.containerRef?.(null);
        };
    }, [participant, isLocal, name]);

    return (
        <div
            ref={containerDomRef}
            className={`flex flex-col items-center justify-center bg-black rounded-xl overflow-hidden ${
                small ? "w-[150px] h-[100px]" : "w-full h-full"
            }`}
            onClick={participant.toggleMain}
        >
            <video
                ref={videoDomRef}
                autoPlay
                muted={isLocal}
                controls={false}
                className="w-full h-full object-cover"
            />
            {!small && (
                <span className="absolute bottom-1 left-1 text-xs text-white bg-black/60 px-1 rounded">
                    {name}
                </span>
            )}
        </div>
    );
};

export default ParticipantView;
