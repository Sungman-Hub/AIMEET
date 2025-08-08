// src/rtc/useGroupCall.js
import { useEffect, useRef, useState, useCallback } from "react";
import createParticipant from "./createParticipant";

/**
 * Kurento 기반 다자간 화상회의용 커스텀 훅
 *
 * @param {string}  token     – JWT(쿼리 파라미터로 전달)
 * @param {string}  myName    – 내 닉네임(= WebSocket userId)
 * @param {string}  roomName  – 회의(Room) ID
 * @returns 회의 참가·퇴장 / 미디어 제어 API와 상태 집합
 */
export default function useGroupCall(token, myName, roomName) {
    /* ──────────── 내부 참조 및 상태 ──────────── */
    const wsRef                 = useRef(null);       // WebSocket 인스턴스
    const participantsRef       = useRef({});         // 직접 수정용(불변성 無)
    const pendingCandidatesRef  = useRef({});         // ICE 큐

    const [participants, setParticipants] = useState({});
    const [micOn,        setMicOn]        = useState(true);
    const [cameraOn,     setCameraOn]     = useState(true);
    const [isScreenSharing, setIsScreenSharing] = useState(false);
    const [sharingName,  setSharingName]  = useState(null);  // 현재 ‘공유 중’ 참가자

    const meRef = useRef(null);                         // 내 participant 객체 보관

    /* participantsRef 동기화 */
    useEffect(() => { participantsRef.current = participants; }, [participants]);

    /* ──────────── 공통 util ──────────── */
    const WS_URL = `wss://i13a503.p.ssafy.io:3001/groupcall?token=${token}`;

    const sendMessage = useCallback(
        (msg) => {
            if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
            wsRef.current.send(JSON.stringify(msg));
        },
        []
    );

    /* ──────────── 미디어 트랙 토글 ──────────── */
    const toggleMic = () => {
        setMicOn((prev) => {
            const next = !prev;
            const sender = meRef.current?.rtcPeer
                ?.peerConnection
                ?.getSenders()
                .find((s) => s.track && s.track.kind === "audio");
            if (sender?.track) sender.track.enabled = next;
            return next;
        });
    };

    const toggleCamera = () => {
        setCameraOn((prev) => {
            const next = !prev;
            meRef.current?.toggleCamera?.(next);   // createParticipant에서 구현
            return next;
        });
    };

    /* ──────────── 화면 공유 ──────────── */
    const toggleScreenShare = () => {
        const next = !isScreenSharing;
        setIsScreenSharing(next);

        /* 로컬 소스 전환 */
        meRef.current?.switchSource?.(next ? "screen" : "webcam");

        /* 방 전체에 알림 */
        sendMessage({
            id: "switchSource",
            name: myName,
            source: next ? "screen" : "webcam",
        });

        /* UI 상태 */
        setSharingName(next ? myName : null);
    };

    /* ──────────── 참가자 관리 ──────────── */
    const addParticipant = useCallback(
        (name, isLocal = false) => {
            if (participantsRef.current[name]) return;      // 중복 방지

            const participant = createParticipant(name, sendMessage);
            if (isLocal) meRef.current = participant;

            setParticipants((prev) => ({ ...prev, [name]: participant }));
        },
        [sendMessage]
    );

    const removeParticipant = useCallback((name) => {
        setParticipants((prev) => {
            const updated = { ...prev };
            if (updated[name]) {
                updated[name].dispose();
                delete updated[name];
            }
            return updated;
        });
    }, []);

    /* ──────────── WebSocket 메시지 핸들러 ──────────── */
    const handleMessage = useCallback(
        (evt) => {
            const parsed = JSON.parse(evt.data);

            switch (parsed.id) {
                /* ---------- 1) 최초 입장 시 기존 참가자 목록 ---------- */
                case "existingParticipants": {
                    addParticipant(myName, true);
                    parsed.data.forEach((name) => addParticipant(name, false));
                    break;
                }

                /* ---------- 2) 새 참가자 ---------- */
                case "newParticipantArrived": {
                    addParticipant(parsed.name, false);
                    break;
                }

                /* ---------- 3) 참가자 퇴장 ---------- */
                case "participantLeft": {
                    removeParticipant(parsed.name);
                    break;
                }

                /* ---------- 4) SDP Answer ---------- */
                case "receiveVideoAnswer": {
                    const { name, sdpAnswer } = parsed;

                    const applyAnswer = (retry = 0) => {
                        const p = participantsRef.current[name];
                        if (!p?.rtcPeer) {
                            if (retry >= 10) {
                                console.warn(`[${name}] rtcPeer 없음 – processAnswer 포기`);
                                return;
                            }
                            setTimeout(() => applyAnswer(retry + 1), 300);
                            return;
                        }
                        p.rtcPeer.processAnswer(sdpAnswer);

                        /* 큐에 저장된 ICE 적용 */
                        const queued = pendingCandidatesRef.current[name] || [];
                        queued.forEach((c) =>
                            p.rtcPeer.addIceCandidate(c, (err) => err && console.error(err))
                        );
                        pendingCandidatesRef.current[name] = [];
                    };
                    applyAnswer();
                    break;
                }

                /* ---------- 5) ICE Candidate ---------- */
                case "iceCandidate": {
                    const { name, candidate } = parsed;
                    const p = participantsRef.current[name];
                    if (p?.rtcPeer) {
                        p.rtcPeer.addIceCandidate(candidate, (err) => err && console.error(err));
                    } else {
                        if (!pendingCandidatesRef.current[name])
                            pendingCandidatesRef.current[name] = [];
                        pendingCandidatesRef.current[name].push(candidate);
                    }
                    break;
                }

                /* ---------- 6) 화면공유 / 해제 ---------- */
                case "switchSource": {
                    const { name, source } = parsed;
                    if (source === "screen") {
                        setSharingName(name);
                        if (name !== myName) setIsScreenSharing(false); // 내 공유가 아님
                    } else {
                        setSharingName((prev) => (prev === name ? null : prev));
                    }
                    break;
                }

                /* ---------- default ---------- */
                default:
                    console.warn("Unknown message:", parsed);
            }
        },
        [addParticipant, removeParticipant, myName]
    );

    /* ──────────── WebSocket 연결 ──────────── */
    useEffect(() => {
        const ws = new WebSocket(WS_URL);
        wsRef.current = ws;

        ws.onmessage = handleMessage;
        ws.onerror   = (e) => console.error("WebSocket error:", e);
        ws.onclose   = () => console.warn("WebSocket closed");

        window.addEventListener("beforeunload", () => ws.close());
        return () => ws.close();
    }, [handleMessage]); // eslint-disable-line react-hooks/exhaustive-deps

    /* ──────────── 방 참가 / 퇴장 ──────────── */
    const joinRoom = useCallback(() => {
        if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
            console.warn("WebSocket 미연결 – 재시도");
            setTimeout(joinRoom, 500);
            return;
        }
        sendMessage({ id: "joinRoom", userId: myName, meetingId: roomName });
    }, [myName, roomName, sendMessage]);

    const leaveRoom = useCallback(() => {
        sendMessage({ id: "leaveRoom" });
        Object.values(participantsRef.current).forEach((p) => p.dispose());
        setParticipants({});
        meRef.current = null;
        wsRef.current?.close();
    }, [sendMessage]);

    /* ──────────── 반환값 ──────────── */
    return {
        /* 상태 */
        participants,
        micOn,
        cameraOn,
        isScreenSharing,
        sharingName,

        /* 제어 함수 */
        joinRoom,
        leaveRoom,
        toggleMic,
        toggleCamera,
        toggleScreenShare,
    };
}
