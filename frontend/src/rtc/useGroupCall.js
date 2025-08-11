// src/hooks/useGroupCall.js
import { useEffect, useRef, useState, useCallback } from "react";
import createParticipant from "./createParticipant";
import axios from "@/apis/axiosInstance"; // ⬅️ 닉네임 조회용

export default function useGroupCall(token, myName, roomName) {
    const wsRef = useRef(null);

    const [participants, setParticipants] = useState({});
    const participantsRef = useRef(participants);
    useEffect(() => { participantsRef.current = participants; }, [participants]);

    const pendingCandidatesRef = useRef({});

    const meRef = useRef(null);
    const [micOn, setMicOn] = useState(true);
    const [cameraOn, setCameraOn] = useState(true);
    const [isScreenSharing, setIsScreenSharing] = useState(false); // 내 상태
    const [sharingName, setSharingName] = useState(null); // 방 전체의 ‘현재 공유자’
    const [sttSignal, setSttSignal] = useState(null);

    // 닉네임 맵 (A안)
    const [nickMap, setNickMap] = useState({});
    const nickMapRef = useRef(nickMap);

    const [roomClosed, setRoomClosed] = useState(false);
    const [roomCloseReason, setRoomCloseReason] = useState(null);
    useEffect(() => { nickMapRef.current = nickMap; }, [nickMap]);

    // 닉네임 조회 (이미 있으면 skip)
    const ensureNickname = useCallback(async (id) => {
        if (!id) return null;
        if (nickMapRef.current[id]) return nickMapRef.current[id];
        try {
            const { data } = await axios.get(`/users/${id}`); // ← 엔드포인트는 프로젝트에 맞게 사용 중
            const nickname =
                data?.nickname ??
                data?.user?.nickname ??
                data?.profile?.nickname ??
                String(id);
            setNickMap((prev) => ({ ...prev, [id]: nickname }));
            return nickname;
        } catch (e) {
            // 실패 시 fallback으로 id 자체를 노출
            setNickMap((prev) => ({ ...prev, [id]: String(id) }));
            return String(id);
        }
    }, []);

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
        meRef.current.switchSource(source, toggleScreenShare); // createParticipant에 위임
        if (source === "screen") {
            console.log(`[${myName}] 🖥️ 화면공유 시작`);
        }

        // 모든 참가자에게 알림
        sendMessage({ id: "switchSource", name: myName, source });

        // UI 전역 상태 업데이트
        setSharingName(sharing ? myName : null);
        return sharing;
    };

    // 모든 캡처를 강제로 중지하는 유틸
    const hardStopAllCapture = () => {
        const stopStream = (s) => s && s.getTracks().forEach(t => { try { t.stop(); } catch { } });

        try {
            const me = meRef.current;
            const pc = me?.rtcPeer?.peerConnection;

            // 1) 표준 API 경로: 모든 송신 트랙 detach + stop
            pc?.getSenders?.().forEach(s => {
                try { s.replaceTrack?.(null); } catch { }
                try { s.track?.stop(); } catch { }
            });

            // 2) 구형 getLocalStreams 경로도 안전하게
            const streams = pc?.getLocalStreams?.() || [];
            streams.forEach(stopStream);

            // 3) 우리가 보관한 레퍼런스들(이름은 프로젝트에 맞게)
            stopStream(me?.webcamStream);
            stopStream(me?.screenStream);
            (me?.screenTracks || []).forEach(t => { try { t.stop(); } catch { } });
            stopStream(me?.localStream);
            stopStream(me?.displayStream);

            // 4) MediaRecorder / AudioContext 사용 중이면 종료
            try { me?.mediaRecorder && me.mediaRecorder.state !== "inactive" && me.mediaRecorder.stop(); } catch { }
            try { me?.audioContext && me.audioContext.state !== "closed" && me.audioContext.close(); } catch { }
        } catch (e) {
            console.warn("hardStopAllCapture error:", e);
        }
    };

    // 서버 강제 종료 시에만 쓰는 정리 함수
    const handleServerRoomClosed = useCallback((reason) => {
        try {
            // 캡처/송신 트랙 전부 끄기
            hardStopAllCapture();

            // 참가자 정리 (로컬 포함)
            Object.values(participantsRef.current).forEach((p) => p.dispose?.());
            setParticipants({});
            meRef.current = null;

            // UI 상태 리셋
            setIsScreenSharing(false);
            setSharingName(null);

            // 표시용 플래그
            setRoomClosed(true);
            setRoomCloseReason(reason || "방이 종료되었습니다.");
        } finally {
            try { wsRef.current?.close(); } finally { wsRef.current = null; }
        }
    }, [hardStopAllCapture]);

    const broadcastStt = useCallback((action) => {
        // action: "start" | "stop"
        sendMessage({ id: "sttControl", action, name: myName, room: roomName });
        // 내 화면에서도 즉시 반영되도록 로컬 state도 업데이트
        // setSttSignal({ action, from: myName, ts: Date.now() });
    }, [sendMessage, myName, roomName]);

    const toggleMic = (onMic) => {
        setMicOn(onMic);
        const stream = meRef.current?.rtcPeer?.peerConnection?.getLocalStreams?.()[0];
        const track = stream?.getAudioTracks?.()[0];
        if (track) track.enabled = onMic;
        console.log(track);
        return onMic;
    };

    const toggleCamera = (onCamera) => {
        setCameraOn(onCamera);
        const stream = meRef.current?.rtcPeer?.peerConnection?.getLocalStreams?.()[0];
        const track = stream?.getVideoTracks?.()[0];
        if (track) track.enabled = onCamera;
        console.log(track);
        return onCamera;
    };

    const switchMicDevice = useCallback(async (deviceId) => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                audio: { deviceId: deviceId ? { exact: deviceId } : undefined },
                video: false,
            });
            const newTrack = stream.getAudioTracks()[0];
            if (!newTrack) throw new Error("오디오 트랙 없음");

            const pc = meRef.current?.rtcPeer?.peerConnection;
            // 1) 표준: sender 교체
            let replaced = false;
            pc?.getSenders?.().forEach((s) => {
                if (s.track && s.track.kind === "audio") {
                    s.replaceTrack(newTrack);
                    replaced = true;
                }
            });

            // 2) 레거시 스트림 경로도 보정
            const oldStream = pc?.getLocalStreams?.()[0];
            if (oldStream) {
                const old = oldStream.getAudioTracks()[0];
                if (old && old !== newTrack) {
                    old.stop?.();
                    oldStream.removeTrack?.(old);
                    oldStream.addTrack?.(newTrack);
                }
            }
            return true;
        } catch (e) {
            console.warn("switchMicDevice 실패:", e);
            return false;
        }
    }, []);


    const addParticipant = useCallback((name, isLocal = false) => {
        const participant = createParticipant(name, sendMessage);
        console.log("✅ addParticipant called for:", name);

        if (isLocal) {
            meRef.current = participant;
            console.log("meRef.current", meRef.current);
        }

        setParticipants((prev) => ({ ...prev, [name]: participant }));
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

    const handleMessage = useCallback(
        (message) => {
            const parsed = JSON.parse(message.data);
            console.log("📩 Received:", parsed);

            switch (parsed.id) {
                case "existingParticipants": {
                    // 서버 포맷이 parsed.data 또는 parsed.participants 또는 배열일 수 있어 백워드 호환
                    const rawList = parsed.data ?? parsed.participants ?? [];
                    // 문자열/객체 섞여도 처리
                    const ids = rawList.map((p) =>
                        typeof p === "string" ? p : p.userName ?? p.name ?? p
                    );

                    addParticipant(myName, true);
                    ids.forEach((id) => addParticipant(id, false));

                    // 닉네임 매핑 확보 (나 포함)
                    [myName, ...ids].forEach((id) => ensureNickname(id));
                    break;
                }

                case "newParticipantArrived": {
                    const uid = parsed.name ?? parsed.userName;
                    if (!uid) {
                        console.warn("newParticipantArrived without name/userName");
                        break;
                    }
                    addParticipant(uid, false);
                    ensureNickname(uid);
                    break;
                }

                case "participantLeft": {
                    removeParticipant(parsed.name ?? parsed.userName);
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
                        if (!pendingCandidatesRef.current[name]) {
                            pendingCandidatesRef.current[name] = [];
                        }
                        pendingCandidatesRef.current[name].push(candidate);
                        console.warn(`[${name}] ⏳ ICE 대상 없음 → 큐에 저장`);
                    }
                    break;
                }

                case "switchSource": {
                    const { name, source } = parsed;
                    if (source === "screen") {
                        setSharingName(name);
                        if (name !== myName) setIsScreenSharing(false);
                    } else {
                        setSharingName((prev) => (prev === name ? null : prev));
                    }
                    break;
                }

                case "sttControl": {
                    const { action, name } = parsed; // name = 발신자
                    setSttSignal({ action, from: name, ts: Date.now() });
                    break;
                }

                case "roomClosed": {
                    // 서버가 방을 닫았다는 공식 통지
                    const reason = parsed?.message || "호스트가 회의를 종료했습니다.";
                    handleServerRoomClosed(reason);
                    break;
                }

                default: {
                    console.warn("❓ Unknown message:", parsed);
                    break;
                }
            }
        },
        [addParticipant, removeParticipant, myName, ensureNickname]
    );

    const joinRoom = useCallback(() => {
        if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
            console.warn("⏳ WebSocket 아직 연결 안됨. 재시도 중...");
            setTimeout(joinRoom, 500);
            return;
        }

        // 내 닉네임도 미리 확보
        ensureNickname(myName);

        sendMessage({
            id: "joinRoom",
            userId: myName,
            meetingId: roomName,
        });
    }, [ensureNickname, myName, roomName, sendMessage]);

    const leaveRoom = useCallback(async () => {
        // 서버 알림은 에러나도 그냥 진행
        try { sendMessage({ id: "leaveRoom" }); } catch { }

        // ⬇️ 가장 중요: 모든 캡처/공유 트랙을 먼저 종료
        hardStopAllCapture();

        // 참가자 정리 (로컬 포함)
        try {
            Object.values(participantsRef.current).forEach((p) => p.dispose?.());
        } catch { }
        setParticipants({});
        meRef.current = null;

        // UI 상태 리셋
        setIsScreenSharing(false);
        setSharingName(null);

        // WebSocket 종료
        try { wsRef.current?.close(); } finally { wsRef.current = null; }
    }, [sendMessage]);

    useEffect(() => {
        const ws = new WebSocket(WS_URL);
        wsRef.current = ws;
        ws.onmessage = handleMessage;
        ws.onerror = (err) => console.error("WebSocket error:", err);
        ws.onclose = () => console.warn("🔌 WebSocket closed");

        ws.onclose = (ev) => {
            console.warn("🔌 WebSocket closed", ev?.code, ev?.reason);
            // 내가 leaveRoom으로 닫은 게 아니라면, 서버 종료 가능성 → 백업 처리
            if (!roomClosed) {
                handleServerRoomClosed(ev?.reason || "연결이 종료되었습니다.");
            }
        };

        window.onbeforeunload = () => {
            ws?.close();
        };

        return () => {
            ws?.close();
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return {
        participants,
        me: meRef,
        micOn,
        cameraOn,
        isScreenSharing,
        sharingName,
        nickMap,
        joinRoom,
        leaveRoom,
        toggleMic,
        toggleCamera,
        toggleScreenShare,
        switchMicDevice,
        sttSignal,
        broadcastStt,
        roomCloseReason,
        roomClosed,
    };
}
