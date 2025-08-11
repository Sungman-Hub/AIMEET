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
    
    // Python CV 서버 WebSocket 연결
    const cvWsRef = useRef(null);
    const [cvWsConnected, setCvWsConnected] = useState(false);
    const videoCanvasRef = useRef(null);
    const videoContextRef = useRef(null);
    // Python CV 서버 연결
    const connectCvServer = useCallback(async () => {
        try {
            // 먼저 닉네임을 확보
            const nickname = await ensureNickname(myName);
            console.log('[CV WebSocket] 닉네임 확보 완료:', nickname);
            
            const ws = new WebSocket('ws://localhost:3000');
            cvWsRef.current = ws;

            ws.onopen = () => {
                console.log('[CV WebSocket] Python 서버에 연결되었습니다.');
                setCvWsConnected(true);
                
                // 닉네임이 확보된 후 방 입장 메시지 전송
                const joinMessage = {
                    type: 'join',
                    name: myName,
                    room: roomName,
                    nickname: nickname
                };
                console.log('[CV WebSocket] 방 입장 메시지 전송:', joinMessage);
                ws.send(JSON.stringify(joinMessage));
            };

            ws.onmessage = (event) => {
                try {
                    const data = JSON.parse(event.data);
                    handleCvMessage(data);
                } catch (error) {
                    console.error('[CV WebSocket] 메시지 파싱 오류:', error);
                }
            };

            ws.onclose = () => {
                console.log('[CV WebSocket] 연결이 종료되었습니다.');
                setCvWsConnected(false);
            };

            ws.onerror = (error) => {
                console.error('[CV WebSocket] 연결 오류:', error);
                setCvWsConnected(false);
            };

        } catch (error) {
            console.error('[CV WebSocket] 연결 실패:', error);
        }
    }, [myName, roomName]);

    const disconnectCvServer = useCallback(() => {
        if (cvWsRef.current) {
            cvWsRef.current.close();
            cvWsRef.current = null;
        }
        setCvWsConnected(false);
    }, []);

    const handleCvMessage = useCallback((data) => {
        switch (data.type) {
            case 'welcome':
                console.log('[CV WebSocket] 환영 메시지:', data.message);
                break;
            
            case 'join_ack':
                console.log('[CV WebSocket] 방 입장 확인:', data);
                break;
            
            case 'request_speak':
                console.log('[CV] 발언권 요청:', data);
                break;
            
            case 'hand_raise_toast': {
                console.log('[CV] 두 손 감지 발언권 요청 토스트:', data);
                // 토스트 메시지를 MeetingRoom으로 전달하기 위해 이벤트 발생
                const toastEvent = new CustomEvent('handRaiseToast', {
                    detail: {
                        nickname: data.nickname,
                        message: data.message,
                        timestamp: data.timestamp
                    }
                });
                window.dispatchEvent(toastEvent);
                break;
            }
            
            case 'leave_meeting':
                console.log('[CV] 회의 퇴장:', data);
                break;
            
            case 'record_start':
                console.log('[CV] 녹음 시작:', data);
                break;
            
            case 'detection_result':
                if (data.total_detections > 0) {
                    console.log('[CV] 모션 감지:', data);
                }
                break;
            
            default:
                console.log('[CV WebSocket] 알 수 없는 메시지 타입:', data.type);
        }
    }, []);

    // 영상 데이터 전송
    const sendVideoFrame = useCallback(async () => {
        if (!cvWsConnected || !cameraOn) return;

        try {
            // 비디오 캔버스 초기화
            if (!videoCanvasRef.current) {
                const canvas = document.createElement('canvas');
                canvas.width = 640;
                canvas.height = 480;
                videoCanvasRef.current = canvas;
                videoContextRef.current = canvas.getContext('2d');
            }

            // 로컬 비디오 스트림 가져오기
            const stream = await navigator.mediaDevices.getUserMedia({ video: true });
            const video = document.createElement('video');
            video.srcObject = stream;
            video.play();

            // 프레임 캡처 및 전송
            const sendFrame = () => {
                if (!cvWsConnected || !cameraOn) {
                    stream.getTracks().forEach(track => track.stop());
                    return;
                }

                try {
                    // 비디오 프레임을 캔버스에 그리기
                    videoContextRef.current.drawImage(video, 0, 0, 640, 480);
                    
                    // 캔버스를 Base64로 인코딩
                    const imageData = videoCanvasRef.current.toDataURL('image/jpeg', 0.8);
                    
                    // WebSocket으로 전송
                    if (cvWsRef.current && cvWsRef.current.readyState === WebSocket.OPEN) {
                        cvWsRef.current.send(JSON.stringify({
                            type: 'video_frame',
                            image: imageData,
                            room: roomName,
                            name: myName,
                            timestamp: Date.now()
                        }));
                    }
                } catch (error) {
                    console.error('[CV] 프레임 전송 오류:', error);
                }

                // 다음 프레임 전송 (30fps)
                setTimeout(sendFrame, 33);
            };

            sendFrame();
        } catch (error) {
            console.error('[CV] 비디오 스트림 가져오기 실패:', error);
        }
    }, [cvWsConnected, cameraOn, roomName, myName]);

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
    const joinRoom = useCallback((retryCount = 0) => {
        const maxRetries = 5;
        
        // WebSocket 객체가 존재하지 않음
        if (!wsRef.current) {
            if (retryCount >= maxRetries) {
                console.error("❌ WebSocket 객체가 생성되지 않음");
                return;
            }
            console.warn(`⏳ WebSocket 객체 대기 중... (${retryCount + 1}/${maxRetries})`);
            setTimeout(() => joinRoom(retryCount + 1), 2000);
            return;
        }
        
        // WebSocket이 연결되지 않음
        if (wsRef.current.readyState !== WebSocket.OPEN) {
            if (retryCount >= maxRetries) {
                console.error("❌ WebSocket 연결 실패. 상태:", wsRef.current.readyState);
                return;
            }
            
            const stateText = {
                [WebSocket.CONNECTING]: '연결 중',
                [WebSocket.OPEN]: '연결됨',
                [WebSocket.CLOSING]: '종료 중',
                [WebSocket.CLOSED]: '종료됨'
            }[wsRef.current.readyState] || '알 수 없음';
            
            console.warn(`⏳ WebSocket 상태: ${stateText}. 재시도 중... (${retryCount + 1}/${maxRetries})`);
            setTimeout(() => joinRoom(retryCount + 1), 2000);
            return;
        }
        
        // 연결 성공 시 방 입장
        console.log("✅ WebSocket 연결됨. 방 입장 시작");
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

    // Python CV 서버 연결 및 영상 전송
    useEffect(() => {
        if (cameraOn) {
            // async 함수를 호출하기 위해 즉시 실행 함수 사용
            (async () => {
                try {
                    await connectCvServer();
                } catch (error) {
                    console.error('[CV WebSocket] 연결 실패:', error);
                }
            })();
        }
        return () => {
            disconnectCvServer();
        };
    }, [cameraOn, connectCvServer, disconnectCvServer]);

    // 카메라가 켜져있고 CV 서버에 연결되면 영상 전송 시작
    useEffect(() => {
        if (cvWsConnected && cameraOn) {
            sendVideoFrame();
        }
    }, [cvWsConnected, cameraOn, sendVideoFrame]);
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
        // Python CV 서버 관련
        cvWsConnected,
        connectCvServer,
        disconnectCvServer,
        sendVideoFrame,
    };
}