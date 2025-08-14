// ───────────────────────── src/components/ParticipantView.jsx
import React, { useEffect, useRef } from "react";

/**
 * 단일 참가자 화면(비디오) 표시 컴포넌트
 *
 * @param {string}   name        – 참가자 이름
 * @param {boolean}  isLocal     – 본인 여부(오디오 mute 처리)
 * @param {object}   participant – createParticipant()로부터 받은 객체
 * @param {boolean}  small       – ‘공유화면 레이아웃’ 상단 슬라이드용 작게 표시 여부
 */
const ParticipantView = ({ name, isLocal = false, participant, small = false }) => {
    // 참가자 객체가 아직 준비되지 않은 경우 렌더링하지 않음
    if (!participant) return null;

    const videoDomRef = useRef(null);
    const containerDomRef = useRef(null);

    useEffect(() => {
        console.log(`[${name}] 🔌 ParticipantView mounted`);

        // video, container DOM 참조를 participant 측에 연결
        participant.videoRef?.(videoDomRef.current);
        participant.containerRef?.(containerDomRef.current);

        /** 비디오 DOM 연결을 기다린 뒤 peer 생성 */
        const waitAndCreatePeer = (retry = 0) => {
            if (!videoDomRef.current) {
                if (retry < 10) {
                    console.warn(`[${name}] ⏳ videoDomRef 연결 대기… ${retry + 1}회`);
                    setTimeout(() => waitAndCreatePeer(retry + 1), 100);
                } else {
                    console.error(`[${name}] ❌ videoDomRef 연결 실패 – createPeer 중단`);
                }
                return;
            }

            if (!participant.rtcPeer) {
                if (isLocal) {
                    console.log(`[${name}] 🟢 createSendPeer 호출`);
                    participant.createSendPeer?.();
                } else {
                    console.log(`[${name}] 🟡 createRecvPeer 호출`);
                    participant.createRecvPeer?.();
                }
            }


        };

        waitAndCreatePeer();

        /* 레이아웃이 바뀌어도 peer를 끊지 않도록 dispose 제거.
           실제 퇴장은 useGroupCall에서만 수행 */
        return () => {
            participant.videoRef?.(null);
            participant.containerRef?.(null);
        };
    }, []);

    return (
        <div
            ref={containerDomRef}
            /* parent에서 너비·높이를 결정하므로 w-full / h-full 사용 */
            className={`flex flex-col items-center justify-center bg-black rounded-xl overflow-hidden ${small ? "w-[150px] h-[100px]" : "w-full h-full"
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
            {/* 이름 라벨(작은 썸네일에는 생략) */}
            {/* {!small && (
                <span className="absolute bottom-1 left-1 text-xs text-white bg-black/60 px-1 rounded">
                    {name}
                </span>
            )} */}
        </div>
    );
};

export default ParticipantView;
