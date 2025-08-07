// src/hooks/useGroupCall.js
import { useEffect, useRef, useState, useCallback } from "react";
import useParticipant from "./useParticipant";
import createParticipant from "./createParticipant";

/**
 * 그룹 콜 전체 관리 훅
 * - WebSocket 연결
 * - 참가자 목록 관리
 * - signaling 처리
 * - join/leave 관리
 */
export default function useGroupCall(token, myName, roomName) {
    const wsRef = useRef(null); // WebSocket 인스턴스
    const [participants, setParticipants] = useState({}); // { [name]: participant }
    const meRef = useRef(null); // 본인 participant 객체 저장
    const [micOn, setMicOn] = useState(true); // 마이크 상태

    const WS_URL = `wss://70.12.247.29:8080/groupcall?token=${token}`;

    /**
     * 메시지를 WebSocket으로 전송
     */
    const sendMessage = useCallback((msg) => {
        const json = JSON.stringify(msg);
        console.log("📤 Send:", json);
        wsRef.current?.send(json);
    }, []);

    /**
     * 참가자 추가 (본인이면 sendonly, 타인이면 recvonly)
     */
    const addParticipant = useCallback((name, isLocal = false) => {
        const participant = createParticipant(name, sendMessage);
        console.log("✅ addParticipant called for:", name);

        if (isLocal) {
            meRef.current = participant;
            participant.createSendPeer();
        } else {
            participant.createRecvPeer();
        }

        setParticipants((prev) => ({
            ...prev,
            [name]: participant,
        }));
    }, [sendMessage]);

    useEffect(() => {
        console.log("🧾 participants updated:", participants);
    }, [participants]);

    /**
     * 참가자 제거
     */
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

    /**
     * 서버로부터 오는 메시지 처리
     */
    const handleMessage = useCallback((message) => {
        const parsed = JSON.parse(message.data);
        console.log("📩 Received:", parsed);

        switch (parsed.id) {
            case "existingParticipants":
                // 기존 참가자들을 모두 렌더링 + 본인도 추가
                addParticipant(myName, true);
                parsed.data.forEach((name) => addParticipant(name, false));

                // STT 및 AI 스트림은 3초 후 시작
                // setTimeout(startToAIServer, 3000);
                // setTimeout(startRecognition, 3000);
                break;

            case "newParticipantArrived":
                addParticipant(parsed.name, false);
                break;

            case "participantLeft":
                removeParticipant(parsed.name);
                break;

            case "receiveVideoAnswer":
                console.log(`[SIGNAL] 📩 receiveVideoAnswer for ${parsed.name}`);
                console.log(`[SIGNAL] 🔧 SDP Answer:`, parsed.sdpAnswer);
                console.log(`[SIGNAL] 🧠 rtcPeer:`, participants[parsed.name]?.rtcPeer);
                participants[parsed.name]?.rtcPeer?.processAnswer(parsed.sdpAnswer);
                break;

            case "iceCandidate":
                console.log(`[SIGNAL] ❄️ iceCandidate received for ${parsed.name}`);
                console.log(`[SIGNAL] Candidate:`, parsed.candidate);
                participants[parsed.name]?.rtcPeer?.addIceCandidate(parsed.candidate, (error) => {
                    if (error) console.error("ICE candidate error:", error);
                });
                break;

            default:
                console.warn("❓ Unknown message:", parsed);
        }
    }, [addParticipant, removeParticipant, participants, myName]);

    /**
     * joinRoom → register 역할
     */
    const joinRoom = useCallback(() => {
        if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
            console.warn("⏳ WebSocket 아직 연결 안 됨. 500ms 후 재시도...");
            setTimeout(joinRoom, 500);
            return;
        }

        sendMessage({
            id: "joinRoom",
            userId: myName,
            meetingId: roomName,
        });
    }, [myName, roomName, sendMessage]);

    /**
     * 방 나가기 처리
     */
    const leaveRoom = useCallback(() => {
        sendMessage({ id: "leaveRoom" });

        Object.values(participants).forEach((p) => p.dispose());
        setParticipants({});
        meRef.current = null;

        wsRef.current?.close();
        wsRef.current = null;
    }, [sendMessage, participants]);

    /**
     * 마이크 토글 (음성 인식과 연결됨)
     */
    const toggleMic = () => {
        setMicOn((prev) => {
            const next = !prev;
            const stream = meRef.current?.rtcPeer.current?.peerConnection.getLocalStreams()[0];
            const track = stream?.getAudioTracks()[0];
            if (track) track.enabled = next;
            if (next) {
                recognition?.start?.();
            } else {
                recognition?.stop?.();
            }
            return next;
        });
    };

    /**
     * STT 기능 시작
     */
    // const startRecognition = () => {
    //     const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    //     if (!SpeechRecognition) return alert("지원되지 않는 브라우저");

    //     const stream = meRef.current?.rtcPeer.current?.peerConnection.getLocalStreams()[0];
    //     if (!stream) return setTimeout(startRecognition, 1000);

    //     const track = stream.getAudioTracks()[0];
    //     if (!track) return setTimeout(startRecognition, 1000);

    //     const rec = new SpeechRecognition();
    //     rec.lang = "ko-KR";
    //     rec.interimResults = false;
    //     rec.maxAlternatives = 1;

    //     rec.onresult = (event) => {
    //         const transcript = event.results[0][0].transcript;
    //         console.log("📝 인식:", transcript);
    //     };

    //     rec.onerror = (event) => console.error("❌ 오류:", event.error);
    //     rec.onend = () => {
    //         if (micOn) rec.start();
    //     };

    //     rec.start();
    //     console.log("🎤 STT 시작");
    //     window.recognition = rec; // 외부 제어용
    // };

    // /**
    //  * AI 서버로 미디어 스트림 전송 시작
    //  */
    // const startToAIServer = () => {
    //     const stream = meRef.current?.rtcPeer.current?.peerConnection.getLocalStreams()[0];
    //     if (!stream) return setTimeout(startToAIServer, 1000);

    //     const pc = new RTCPeerConnection();
    //     for (const track of stream.getTracks()) {
    //         pc.addTrack(track, stream);
    //     }

    //     pc.createOffer().then((offer) => {
    //         return pc.setLocalDescription(offer);
    //     }).then(() => {
    //         return fetch("https://70.12.247.29/offer", {
    //             method: "POST",
    //             headers: { "Content-Type": "application/json" },
    //             body: JSON.stringify({
    //                 room: roomName,
    //                 name: myName,
    //                 sdp: pc.localDescription.sdp,
    //                 type: pc.localDescription.type,
    //             }),
    //         });
    //     }).then((res) => res.json()).then((answer) => {
    //         pc.setRemoteDescription(new RTCSessionDescription(answer));
    //     }).catch((err) => {
    //         console.error("🤖 AI 서버 연결 실패:", err);
    //     });
    // };

    /**
     * WebSocket 연결 (최초 1회)
     */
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
