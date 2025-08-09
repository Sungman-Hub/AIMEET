// src/hooks/useGroupCall.js
import { useEffect, useRef, useState, useCallback } from "react";
import createParticipant from "./createParticipant";

export default function useGroupCall(token, myName, roomName) {
    const wsRef = useRef(null);
    const [participants, setParticipants] = useState({});
    const participantsRef = useRef(participants);
    const pendingCandidatesRef = useRef({});

    useEffect(() => {
        participantsRef.current = participants;
    }, [participants]);
    const meRef = useRef(null);
    const [micOn, setMicOn] = useState(true);
    const [cameraOn, setCameraOn] = useState(true);
    const [isScreenSharing, setIsScreenSharing] = useState(false); // 내 상태
    const [sharingName, setSharingName] = useState(null);  // 방 전체의 ‘현재 공유자’

    const WS_URL = `wss://i13a503.p.ssafy.io:3001/groupcall?token=${token}`;

    const sendMessage = useCallback((msg) => {
        const json = JSON.stringify(msg);
        console.log("📤 Send:", json);
        wsRef.current?.send(json);
    }, []);

    const toggleScreenShare = (sharing) => {
        setIsScreenSharing(sharing);
        const source = sharing ? "screen" : "webcam";
        console.log("meRef.current = ", meRef.current);
        meRef.current.switchSource(source, toggleScreenShare);   // createParticipant에 위임
        if(source === "screen") {
            console.log(`[${myName}] 🖥️ 화면공유 시작`);
        }

        /* 모든 참가자에게 알림 */
        sendMessage({
            id: "switchSource",
            name: myName,
            source,           // 'screen' | 'webcam'
        });

        /* UI 전역 상태 업데이트 */
        setSharingName(sharing ? myName : null);
        return sharing;
    };

    const toggleMic = (onMic) => {
        setMicOn(onMic);
        const stream = meRef.current?.rtcPeer?.peerConnection?.getLocalStreams?.()[0];
        const track = stream?.getAudioTracks?.()[0];
        if (track) track.enabled = onMic;
        console.log(track)
        return onMic;
    };

    const toggleCamera = (onCamera) => {
        setCameraOn(onCamera);
        const stream = meRef.current?.rtcPeer?.peerConnection?.getLocalStreams?.()[0];
        const track = stream?.getVideoTracks?.()[0];
        if(track) track.enabled = onCamera;
        console.log(track);
        return onCamera;
    }

    const addParticipant = useCallback((name, isLocal = false) => {
        const participant = createParticipant(name, sendMessage);
        console.log("✅ addParticipant called for:", name);

        if (isLocal) {
            meRef.current = participant;
            console.log('meRef.current', meRef.current);
        }

        setParticipants((prev) => ({
            ...prev,
            [name]: participant,
        }));
    }, [sendMessage]);

    const removeParticipant = useCallback((name) => {
        console.log(`❌ [${name}] 퇴장`);
        setParticipants((prev) => {
            const updated = { ...prev };
            if (updated[name]) {
                updated[name].dispose();
                delete updated[name];
            }
            return updated;
        });
    }, []);

    const handleMessage = useCallback((message) => {
        const parsed = JSON.parse(message.data);
        console.log("📩 Received:", parsed);

        switch (parsed.id) {
            case "existingParticipants": {
                addParticipant(myName, true);
                parsed.data.forEach((name) => addParticipant(name, false));
                break;
            }

            case "newParticipantArrived": {
                addParticipant(parsed.name, false);
                break;
            }

            case "participantLeft": {
                removeParticipant(parsed.name);
                break;
            }

            case "receiveVideoAnswer": {
                const name = parsed.name;
                const sdp = parsed.sdpAnswer;

                const tryProcessAnswer = (retry = 0) => {
                    const participant = participantsRef.current[name];

                    if (!participant || !participant.rtcPeer) {
                        if (retry >= 10) {
                            console.warn(`[${name}] ❌ rtcPeer 없음 → 처리 실패`);
                            return;
                        }
                        console.warn(`[${name}] ⏳ rtcPeer 없음 → ${retry + 1}번째 재시도`);
                        setTimeout(() => tryProcessAnswer(retry + 1), 300);
                        return;
                    }

                    console.log(`[${name}] ✅ processAnswer 실행`);
                    participant.rtcPeer.processAnswer(sdp);
                };

                tryProcessAnswer();
                break;
            }

            case "iceCandidate": {
                const { name, candidate } = parsed;
                const participant = participantsRef.current[name];

                if (participant?.rtcPeer) {
                    participant.rtcPeer.addIceCandidate(candidate, (err) => {
                        if (err) console.error("ICE candidate error:", err);
                    });
                } else {
                    // ❗ 큐에 저장
                    if (!pendingCandidatesRef.current[name]) {
                        pendingCandidatesRef.current[name] = [];
                    }
                    pendingCandidatesRef.current[name].push(candidate);
                    console.warn(`[${name}] ⏳ ICE 대상 없음 → 큐에 저장`);
                }
                break;
            }
            /* 🔄 누군가 화면공유/해제 */
            case "switchSource": {
                const { name, source } = parsed;
                if (source === "screen") {
                    setSharingName(name);            // 새 공유자
                    if (name !== myName) setIsScreenSharing(false); // 내가 끊김
                } else {
                    // 본인이 공유를 끊었을 경우에만 sharingName 해제
                    setSharingName((prev) => (prev === name ? null : prev));
                }
                break;
            }

            default: {
                console.warn("❓ Unknown message:", parsed);
                break;
            }
        }
    }, [participants, addParticipant, removeParticipant, myName]);

    const joinRoom = useCallback(() => {
        if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
            console.warn("⏳ WebSocket 아직 연결 안됨. 재시도 중...");
            setTimeout(joinRoom, 500);
            return;
        }

        sendMessage({
            id: "joinRoom",
            userId: myName,
            meetingId: roomName,
        });
    }, []);

    const leaveRoom = useCallback(() => {
        sendMessage({ id: "leaveRoom" });

        Object.values(participants).forEach((p) => p.dispose?.());
        setParticipants({});
        meRef.current = null;

        wsRef.current?.close();
        wsRef.current = null;
    }, [sendMessage, participants]);

    useEffect(() => {
        const ws = new WebSocket(WS_URL);
        wsRef.current = ws;
        ws.onmessage = handleMessage;
        ws.onerror = (err) => console.error("WebSocket error:", err);
        ws.onclose = () => console.warn("🔌 WebSocket closed");

        window.onbeforeunload = () => {
            ws?.close();
        };

        return () => {
            ws?.close();
        };
    }, []);

    return {
        participants,
        me: meRef,
        micOn,
        cameraOn,
        isScreenSharing,
        sharingName,
        joinRoom,
        leaveRoom,
        toggleMic,
        toggleCamera,
        toggleScreenShare,
    };
}
