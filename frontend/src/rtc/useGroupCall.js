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

    const WS_URL = `wss://i13a503.p.ssafy.io:3001/groupcall?token=${token}`;

    const sendMessage = useCallback((msg) => {
        const json = JSON.stringify(msg);
        console.log("📤 Send:", json);
        wsRef.current?.send(json);
    }, []);

    const addParticipant = useCallback((name, isLocal = false) => {
        const participant = createParticipant(name, sendMessage);
        console.log("✅ addParticipant called for:", name);

        if (isLocal) {
            meRef.current = participant;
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
    }, [myName, roomName, sendMessage]);

    const leaveRoom = useCallback(() => {
        sendMessage({ id: "leaveRoom" });

        Object.values(participants).forEach((p) => p.dispose?.());
        setParticipants({});
        meRef.current = null;

        wsRef.current?.close();
        wsRef.current = null;
    }, [sendMessage, participants]);

    const toggleMic = () => {
        setMicOn((prev) => {
            const next = !prev;
            const stream = meRef.current?.rtcPeer?.peerConnection?.getLocalStreams?.()[0];
            const track = stream?.getAudioTracks?.()[0];
            if (track) track.enabled = next;
            return next;
        });
    };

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
        joinRoom,
        leaveRoom,
        toggleMic,
    };
}
