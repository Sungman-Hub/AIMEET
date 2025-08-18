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
    const [sharingName, setSharingName] = useState(null); // 방 전체의 '현재 공유자'
    const [sttSignal, setSttSignal] = useState(null);

    // STT(녹음) 진행 중인지 추적하는 상태 변수
    const [isRecording, setIsRecording] = useState(false);
    // STT 쿨다운 상태 (연속 조작 방지)
    const [sttCooldown, setSttCooldown] = useState(false);
    const sttCooldownTimeoutRef = useRef(null);

    // joinRoom 재시도 타임아웃 관리
    const joinRoomTimeoutRef = useRef(null);

    // 닉네임 맵 (A안)
    const [nickMap, setNickMap] = useState({});
    const nickMapRef = useRef(nickMap);
    const [roomClosed, setRoomClosed] = useState(false);
    const [roomCloseReason, setRoomCloseReason] = useState(null);
    // 방을 나갔는지 추적하는 상태 (재연결 방지용)
    const [hasLeftRoom, setHasLeftRoom] = useState(false);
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

    const WS_URL = `wss://i13a503.p.ssafy.io:3001/groupcall?token=${token}`;

    const sendMessage = useCallback((msg) => {
        const json = JSON.stringify(msg);
        console.log("📤 Send:", json);
        wsRef.current?.send(json);
    }, []);

    const bindCvVideo = useCallback(async (stream) => {
        if (!stream) return;
        try {
            if (!cvVideoElRef.current) {
                const video = document.createElement('video');
                video.muted = true;
                video.playsInline = true;
                cvVideoElRef.current = video;
            }
            if (cvVideoElRef.current.srcObject !== stream) {
                cvVideoElRef.current.srcObject = stream;
                try { await cvVideoElRef.current.play(); } catch (e) { /* iOS 자동재생 제한 등 무시 */ }
            }
        } catch (e) {
            console.warn('[CV] bindCvVideo error:', e);
        }
    }, []);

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
        } catch (err) {
            // 실패 시 fallback으로 id 자체를 노출
            console.warn('닉네임 조회 실패:', err);
            setNickMap((prev) => ({ ...prev, [id]: String(id) }));
            return String(id);
        }
    }, []);

    // ─────────────────────────────────────────────────────────
    // ★ 추가: 로컬 프리뷰 재바인딩 유틸
    // ─────────────────────────────────────────────────────────
    const attachLocalPreview = useCallback((streamOrNull) => {
        try {
            const v =
                meRef.current?.videoElement ||
                meRef.current?.getVideoElement?.();
            if (v) {
                v.srcObject = streamOrNull || null;
                if (streamOrNull) {
                    v.muted = true;
                    v.playsInline = true;
                    v.play?.().catch(() => { });
                }
            }
        } catch (e) {
            console.warn('attachLocalPreview error:', e);
        }
    }, []);

    // ─────────────────────────────────────────────────────────
    // ★ 추가: 카메라 OFF 시 원격으로 보낼 검정 비디오 트랙 관리(LED 영향 없음)
    // ─────────────────────────────────────────────────────────
    const offVideoTrackRef = useRef(null);
    const offVideoCanvasRef = useRef(null);
    const offVideoTimerRef = useRef(null);

    const stopOffVideoTrack = useCallback(() => {
        try {
            if (offVideoTimerRef.current) {
                clearInterval(offVideoTimerRef.current);
                offVideoTimerRef.current = null;
            }
            if (offVideoTrackRef.current) {
                try { offVideoTrackRef.current.stop(); } catch (_) { }
                offVideoTrackRef.current = null;
            }
            offVideoCanvasRef.current = null;
        } catch (e) {
            console.warn('stopOffVideoTrack error:', e);
        }
    }, []);

    const getOffVideoTrack = useCallback(() => {
        // 이미 있으면 재사용
        if (offVideoTrackRef.current) return offVideoTrackRef.current;

        const canvas = document.createElement('canvas');
        canvas.width = 640;
        canvas.height = 480;
        const ctx = canvas.getContext('2d');

        const drawBlack = () => {
            ctx.fillStyle = 'black';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
        };
        drawBlack();

        // 일부 브라우저는 프레임이 갱신되어야 안정적으로 전송되므로 1초 주기로 다시 칠함
        offVideoTimerRef.current = setInterval(drawBlack, 1000);

        const stream = canvas.captureStream(5); // 낮은 fps로 충분
        const track = stream.getVideoTracks()[0];
        offVideoCanvasRef.current = canvas;
        offVideoTrackRef.current = track;
        return track;
    }, []);

    // ─────────────────────────────────────────────────────────
    // CV 전송 재사용/정리 레퍼런스
    // ─────────────────────────────────────────────────────────
    const cvCaptureStreamRef = useRef(null);
    const cvVideoElRef = useRef(null);
    const frameTimerRef = useRef(null);

    const stopCvCapture = useCallback(() => {
        try {
            if (frameTimerRef.current) {
                clearTimeout(frameTimerRef.current);
                frameTimerRef.current = null;
            }
            const s = cvCaptureStreamRef.current;
            if (s) {
                s.getTracks?.().forEach(t => { try { t.stop(); } catch (_) { } });
            }
            cvCaptureStreamRef.current = null;

            if (cvVideoElRef.current) {
                try {
                    cvVideoElRef.current.pause?.();
                    cvVideoElRef.current.srcObject = null;
                } catch (_) { }
                cvVideoElRef.current = null;
            }
        } catch (e) {
            console.warn('[CV] stopCvCapture error:', e);
        }
    }, []);

    // ★ 수정: WebRTC 로컬 비디오 트랙 정지 + 검정 트랙으로 대체(원격 정지화면 방지)
    const stopLocalVideoCapture = useCallback(() => {
        try {
            const pc = meRef.current?.rtcPeer?.peerConnection;
            const blackTrack = getOffVideoTrack(); // 검정 트랙

            // sender에 검정 트랙으로 교체
            pc?.getSenders?.().forEach((s) => {
                if (s.track && s.track.kind === "video") {
                    try { s.track.stop?.(); } catch (e) { console.warn('video track stop 실패:', e); }
                    try { s.replaceTrack?.(blackTrack); } catch (e) { console.warn('replaceTrack(black) 실패:', e); }
                }
            });

            // 레거시 localStreams도 검정으로 유지(원격/자기 프리뷰 안전성)
            const oldStream = pc?.getLocalStreams?.()[0];
            if (oldStream) {
                // 기존 비디오 트랙 제거
                const old = oldStream.getVideoTracks?.()[0];
                if (old) {
                    try { old.stop?.(); } catch (_) { }
                    try { oldStream.removeTrack?.(old); } catch (_) { }
                }
                // 검정 트랙을 프리뷰용으로 하나 더 붙여줘도 됨(선택)
                try { oldStream.addTrack?.(blackTrack.clone()); } catch (_) { }
            }

            // 내 화면은 완전한 '검정'으로 보이게 프리뷰도 맞춤
            attachLocalPreview(new MediaStream([blackTrack.clone()]));
        } catch (e) {
            console.warn('stopLocalVideoCapture error:', e);
            // 실패 시 프리뷰만 강제로 끔
            attachLocalPreview(null);
        }
    }, [attachLocalPreview, getOffVideoTrack]);

    // ★ 수정: 로컬 비디오 재시작(LED 켜짐) + 프리뷰 재바인딩
    const startLocalVideoCapture = useCallback(async () => {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        const newTrack = stream.getVideoTracks()[0];
        if (!newTrack) throw new Error("비디오 트랙 없음");

        // 기존 검정 트랙 정리
        stopOffVideoTrack();

        // 우리가 추적(leave/hard stop 때 정리 용이)
        meRef.current = meRef.current || {};
        meRef.current.webcamStream = stream;

        const pc = meRef.current?.rtcPeer?.peerConnection;

        // 표준: video sender에 새 트랙으로 교체
        try {
            let hasVideoSender = false;
            pc?.getSenders?.().forEach((s) => {
                if (!s) return;
                if (s.track?.kind === "video" || (s.track == null && s?.transport)) {
                    hasVideoSender = true;
                    try { s.replaceTrack?.(newTrack); } catch (e) { console.warn('video replaceTrack 실패:', e); }
                }
            });
            // 혹시 비디오 sender가 없다면, 레거시 스트림 경로에 추가
            if (!hasVideoSender) {
                const sendStream = pc?.getLocalStreams?.()[0];
                sendStream?.addTrack?.(newTrack);
            }
        } catch (e) {
            console.warn('sender 교체 실패:', e);
        }

        // 레거시: localStreams에도 반영
        try {
            const oldStream = pc?.getLocalStreams?.()[0];
            if (oldStream) {
                const old = oldStream.getVideoTracks?.()[0];
                if (old && old !== newTrack) {
                    try { old.stop?.(); } catch (_) { }
                    try { oldStream.removeTrack?.(old); } catch (_) { }
                }
                try { oldStream.addTrack?.(newTrack); } catch (_) { }
            }
        } catch (e) {
            console.warn('localStreams 보정 실패:', e);
        }

        // ★ 핵심: 로컬 프리뷰에 새 스트림 재바인딩(내 화면이 검정으로 남지 않도록)
        attachLocalPreview(stream);

        return stream;
    }, [attachLocalPreview, stopOffVideoTrack]);

    // 모든 캡처를 강제로 중지하는 유틸
    const hardStopAllCapture = useCallback(() => {
        const stopStream = (s) => s && s.getTracks().forEach(t => { try { t.stop(); } catch (err) { console.warn('Track stop error:', err); } });

        try {
            const me = meRef.current;
            const pc = me?.rtcPeer?.peerConnection;

            // 1) 표준 API 경로: 모든 송신 트랙 detach + stop
            pc?.getSenders?.().forEach(s => {
                try { s.replaceTrack?.(null); } catch (err) { console.warn('replaceTrack error:', err); }
                try { s.track?.stop(); } catch (err) { console.warn('Track stop error:', err); }
            });

            // 2) 구형 getLocalStreams 경로도 안전하게
            const streams = pc?.getLocalStreams?.() || [];
            streams.forEach(stopStream);

            // 3) 우리가 보관한 레퍼런스들
            stopStream(me?.webcamStream);
            stopStream(me?.screenStream);
            (me?.screenTracks || []).forEach(t => { try { t.stop(); } catch (err) { console.warn('Track stop error:', err); } });
            stopStream(me?.localStream);
            stopStream(me?.displayStream);

            // 4) MediaRecorder / AudioContext 사용 중이면 종료
            try { me?.mediaRecorder && me.mediaRecorder.state !== "inactive" && me.mediaRecorder.stop(); } catch (err) { console.warn('MediaRecorder stop error:', err); }
            try { me?.audioContext && me.audioContext.state !== "closed" && me.audioContext.close(); } catch (err) { console.warn('AudioContext close error:', err); }

            // 5) 전역 추적 스트림 정리(선택)
            try {
                if (window.mediaStreams) {
                    window.mediaStreams.forEach(stream => {
                        if (stream && stream.getTracks) {
                            stream.getTracks().forEach(track => {
                                try { track.stop(); } catch (err) { console.warn('트랙 중지 실패:', err); }
                            });
                        }
                    });
                    window.mediaStreams = [];
                }
            } catch (err) {
                console.warn('전역 미디어 스트림 정리 실패:', err);
            }

            // ★ 추가: 검정 트랙/타이머 정리
            stopOffVideoTrack();

            // ★ 추가: CV 루프/스트림 정리
            stopCvCapture();

            // 프리뷰도 끔
            attachLocalPreview(null);

            console.log('🔒 모든 미디어 캡처 및 권한이 해제되었습니다.');
        } catch (err) {
            console.warn("hardStopAllCapture error:", err);
        }
    }, [stopOffVideoTrack, stopCvCapture, attachLocalPreview]);

    const broadcastStt = useCallback((action) => {
        // 쿨다운 중이면 조작 무시
        if (sttCooldown) {
            console.log(`[STT] 쿨다운 중입니다. ${action} 조작이 무시됩니다.`);
            return false;
        }

        // action: "start" | "stop"
        sendMessage({ id: "sttControl", action, name: myName, room: roomName });

        // 녹음 상태 추적
        setIsRecording(action === "start");
        console.log(`[STT] 녹음 상태 변경: ${action === "start" ? "시작" : "중지"}`);

        // 쿨다운 시작 (5초)
        setSttCooldown(true);
        if (sttCooldownTimeoutRef.current) {
            clearTimeout(sttCooldownTimeoutRef.current);
        }
        sttCooldownTimeoutRef.current = setTimeout(() => {
            setSttCooldown(false);
            console.log('[STT] 쿨다운이 해제되었습니다.');
        }, 5000);

        return true;
    }, [sendMessage, myName, roomName, sttCooldown]);
    const disconnectCvServer = useCallback(() => {
        // 방을 나간 상태면 재연결 시도하지 않음 (연결은 해제)
        if (hasLeftRoom) {
            console.log('[CV WebSocket] 방을 나간 상태입니다. 재연결을 시도하지 않습니다.');
        }

        // 재연결 타이머 정리
        if (cvReconnectTimeoutRef.current) {
            clearTimeout(cvReconnectTimeoutRef.current);
            cvReconnectTimeoutRef.current = null;
        }
        setCvWsReconnecting(false);

        if (cvWsRef.current) {
            try { cvWsRef.current.close(); } catch (_) { }
            cvWsRef.current = null;
        }
        setCvWsConnected(false);

        // CV 프레임 전송 루프/스트림도 즉시 종료 (LED 해제)
        stopCvCapture();

        // 비디오 캔버스 컨텍스트 정리
        if (videoCanvasRef.current) {
            videoCanvasRef.current = null;
        }
        if (videoContextRef.current) {
            videoContextRef.current = null;
        }
    }, [hasLeftRoom, stopCvCapture]);

    const leaveRoom = useCallback(async () => {
        // 방을 나간 상태로 표시 (재연결 방지)
        setHasLeftRoom(true);

        // 카메라를 먼저 끄기 (CV WebSocket 연결 해제를 위해)
        setCameraOn(false);

        // 서버 알림은 에러나도 그냥 진행
        try { sendMessage({ id: "leaveRoom" }); } catch (err) { console.warn('leaveRoom 메시지 전송 실패:', err); }

        // STT 쿨다운 타이머 정리
        if (sttCooldownTimeoutRef.current) {
            clearTimeout(sttCooldownTimeoutRef.current);
            sttCooldownTimeoutRef.current = null;
        }
        setSttCooldown(false);

        // joinRoom 재시도 타임아웃 정리
        if (joinRoomTimeoutRef.current) {
            clearTimeout(joinRoomTimeoutRef.current);
            joinRoomTimeoutRef.current = null;
        }

        // CV WebSocket 연결 해제 (재연결 방지)
        disconnectCvServer();

        // ⬇️ 가장 중요: 모든 캡처/공유 트랙을 먼저 종료
        hardStopAllCapture();

        // 참가자 정리 (로컬 포함)
        try {
            Object.values(participantsRef.current).forEach((p) => p.dispose?.());
        } catch (err) { console.warn('참가자 정리 실패:', err); }
        setParticipants({});
        meRef.current = null;

        // UI 상태 리셋
        setIsScreenSharing(false);
        setSharingName(null);

        // WebSocket 종료
        try { if (wsRef.current) wsRef.current.close(); } finally { wsRef.current = null; }
    }, [sendMessage, hardStopAllCapture, participantsRef, disconnectCvServer]);

    // 서버 강제 종료 시에만 쓰는 정리 함수
    const handleServerRoomClosed = useCallback((reason) => {
        try {
            // 카메라를 먼저 끄기 (CV WebSocket 연결 해제를 위해)
            setCameraOn(false);

            // joinRoom 재시도 타임아웃 정리
            if (joinRoomTimeoutRef.current) {
                clearTimeout(joinRoomTimeoutRef.current);
                joinRoomTimeoutRef.current = null;
            }

            // CV WebSocket 연결 해제 (재연결 방지)
            disconnectCvServer();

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
            try { if (wsRef.current) wsRef.current.close(); } finally { wsRef.current = null; }
        }
    }, [hardStopAllCapture, participantsRef, setCameraOn, disconnectCvServer]);

    const isRecordingRef = useRef(isRecording);
    useEffect(() => { isRecordingRef.current = isRecording; }, [isRecording]);

    const handleCvMessage = useCallback((data) => {
        const isRec = isRecordingRef.current;
        switch (data.type) {
            case 'welcome':
                console.log('[CV WebSocket] 환영 메시지:', data.message);
                break;

            case 'join_ack':
                console.log('[CV WebSocket] 방 입장 확인:', data);
                break;

            case 'request_speak':
                console.log('[CV] 발언권 요청:', data);
                if (data.event === 'hand_raised') {
                    console.log('[CV] 손들기로 인한 발언권 요청 - 토스트만 표시');
                }
                break;

            case 'hand_raise_toast': {
                console.log('[CV] 두 손 감지 발언권 요청 토스트:', data);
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
                if (data.event === 'two_hands_wave' || data.event === 'two_hands_detected') {
                    console.log('[CV] 두 손 감지로 인한 자동 회의 퇴장');
                    setTimeout(() => {
                        axios.patch(`/meetings/${roomName}`, { isRecording: false });
                        leaveRoom();
                    }, 2000);
                }
                break;

            case 'record_start': {
                console.log('[CV] 녹음 토글:', data);
                if (data.event === 'hand_swipe') {
                    if (!window.__sttCooldown) {
                        window.__sttCooldown = true;
                        setTimeout(() => (window.__sttCooldown = false), 5000);
                        const action = isRec ? "stop" : "start";
                        sendMessage({ id: "sttControl", action, name: myName, room: roomName });
                        axios.patch(`/meetings/${roomName}`, { isRecording: action === "start" });
                    }
                }
                break;
            }

            case 'detection_result':
                if (data.total_detections > 0) {
                    console.log('[CV] 모션 감지:', data);
                }
                break;

            default:
                console.log('[CV WebSocket] 알 수 없는 메시지 타입:', data.type);
        }
    }, [leaveRoom, myName, roomName, sendMessage]);

    // Python CV 서버 WebSocket 연결
    const cvWsRef = useRef(null);
    const [cvWsConnected, setCvWsConnected] = useState(false);
    const [cvWsReconnecting, setCvWsReconnecting] = useState(false);
    const cvReconnectTimeoutRef = useRef(null);
    const videoCanvasRef = useRef(null);
    const videoContextRef = useRef(null);

    // Python CV 서버 연결
    const connectCvServer = useCallback(async () => {
        // 이미 연결 중이거나 재연결 중이면 중복 실행 방지
        if (cvWsRef.current?.readyState === WebSocket.OPEN || cvWsReconnecting) {
            console.log('[CV WebSocket] 이미 연결 중이거나 재연결 중입니다.');
            return;
        }

        // 방을 나간 상태면 재연결 시도하지 않음
        if (hasLeftRoom) {
            console.log('[CV WebSocket] 방을 나간 상태입니다. 재연결을 시도하지 않습니다.');
            return;
        }

        try {
            const nickname = await ensureNickname(myName);
            console.log('[CV WebSocket] 닉네임 확보 완료:', nickname);
            const ws = new WebSocket('wss://i13a503.p.ssafy.io:3000/');
            // const ws = new WebSocket('ws://localhost:3000/');
            cvWsRef.current = ws;

            ws.onopen = () => {
                console.log('[CV WebSocket] Python 서버에 연결되었습니다.');
                setCvWsConnected(true);
                setCvWsReconnecting(false);
                if (cvReconnectTimeoutRef.current) {
                    clearTimeout(cvReconnectTimeoutRef.current);
                    cvReconnectTimeoutRef.current = null;
                }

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
                // 연결이 끊어지면 자동 재연결 시도 (방을 나간 상태가 아닐 때만)
                if (cameraOn && !cvWsReconnecting && !hasLeftRoom) {
                    console.log('[CV WebSocket] 2초 후 재연결을 시도합니다...');
                    setCvWsReconnecting(true);
                    cvReconnectTimeoutRef.current = setTimeout(() => {
                        if (cameraOn && !hasLeftRoom) {
                            console.log('[CV WebSocket] 재연결 시도 중...');
                            connectCvServer();
                        }
                    }, 2000);
                }
            };

            ws.onerror = (error) => {
                console.error('[CV WebSocket] 연결 오류:', error);
                setCvWsConnected(false);
            };

        } catch (error) {
            console.error('[CV WebSocket] 연결 실패:', error);
            setCvWsReconnecting(false);
        }
    }, [myName, roomName, ensureNickname, handleCvMessage, cameraOn, cvWsReconnecting, hasLeftRoom]);

    // 영상 데이터 전송 (CV)
    const sendVideoFrame = useCallback(async () => {
        if (!cvWsConnected || !cameraOn || hasLeftRoom) return;

        try {
            // 비디오 캔버스 초기화
            if (!videoCanvasRef.current) {
                const canvas = document.createElement('canvas');
                canvas.width = 640;
                canvas.height = 480;
                videoCanvasRef.current = canvas;
                videoContextRef.current = canvas.getContext('2d');
            }

            // 재사용 가능한 스트림 확보 (가능하면 meRef의 webcamStream 재사용)
            // let stream = cvCaptureStreamRef.current || meRef.current?.webcamStream;
            // if (!stream) {
            //     stream = await navigator.mediaDevices.getUserMedia({ video: true });
            //     cvCaptureStreamRef.current = stream;
            //     if (!window.mediaStreams) window.mediaStreams = [];
            //     window.mediaStreams.push(stream);
            // } else {
            //     cvCaptureStreamRef.current = stream;
            // }

            // // 비디오 엘리먼트 준비
            // if (!cvVideoElRef.current) {
            //     const video = document.createElement('video');
            //     video.srcObject = stream;
            //     video.muted = true;
            //     try { await video.play(); } catch (_) { }
            //     cvVideoElRef.current = video;
            // }
            const isLive = (s) => {
                try { const t = s?.getVideoTracks?.()[0]; return !!t && t.readyState === 'live'; } catch { return false; }
            };
            let stream = cvCaptureStreamRef.current;
            if (!isLive(stream)) stream = meRef.current?.webcamStream;
            if (!isLive(stream)) {
                // 최후 수단: 새로 획득 (일부 환경에서 필요)
                stream = await navigator.mediaDevices.getUserMedia({ video: true });
            }
            cvCaptureStreamRef.current = stream;
            // ✅ 로컬 프리뷰 때와 동일한 방식으로 CV 비디오에도 바인딩
            await bindCvVideo(stream);

            const sendLoop = () => {
                if (!cvWsConnected || !cameraOn || hasLeftRoom) {
                    stopCvCapture();
                    return;
                }

                try {
                    videoContextRef.current.drawImage(cvVideoElRef.current, 0, 0, 640, 480);
                    const imageData = videoCanvasRef.current.toDataURL('image/jpeg', 0.8);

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

                // 5fps
                frameTimerRef.current = setTimeout(sendLoop, 200);
            };

            if (frameTimerRef.current) {
                clearTimeout(frameTimerRef.current);
                frameTimerRef.current = null;
            }
            sendLoop();
        } catch (error) {
            console.error('[CV] 비디오 스트림 준비/전송 실패:', error);
            stopCvCapture();
        }
    }, [cvWsConnected, cameraOn, roomName, myName, hasLeftRoom, stopCvCapture]);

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

    const toggleMic = (onMic) => {
        setMicOn(onMic);
        const stream = meRef.current?.rtcPeer?.peerConnection?.getLocalStreams?.()[0];
        const track = stream?.getAudioTracks?.()[0];
        if (track) track.enabled = onMic;
        console.log(track);
        return onMic;
    };

    // ★ 수정: LED 동기화 + 원격 검정 + 로컬 프리뷰 재바인딩
    const toggleCamera = (onCamera) => {
        setCameraOn(onCamera);

        if (!onCamera) {
            // 1) CV 전송/스트림 즉시 정지 (LED 해제에 영향)
            stopCvCapture();
            // 2) WebRTC 쪽: 실제 카메라 트랙은 stop, 원격엔 검정 트랙 송출
            stopLocalVideoCapture();
            return false;
        }

        // 켤 때: 새 트랙을 얻어 sender에 replaceTrack → LED 켜짐 + 프리뷰 재바인딩
        (async () => {
            try {
                const stream = await startLocalVideoCapture();
                // CV와도 공유(별도 스트림 열지 않도록)
                // if (!cvCaptureStreamRef.current) {
                //     cvCaptureStreamRef.current = stream;
                // }
                cvCaptureStreamRef.current = stream;
                await bindCvVideo(stream);
                // CV WS 연결되어 있으면 전송 루프 재가동
                if (cvWsConnected) {
                    sendVideoFrame();
                }
                meRef.current.rtcPeer.localVideo.srcObject = stream;
            } catch (e) {
                console.error('카메라 재시작 실패:', e);
            }
        })();

        return true;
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
            pc?.getSenders?.().forEach((s) => {
                if (s.track && s.track.kind === "audio") {
                    s.replaceTrack(newTrack);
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
        } catch (err) {
            console.warn("switchMicDevice 실패:", err);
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
                    const rawList = parsed.data ?? parsed.participants ?? [];
                    const ids = rawList.map((p) =>
                        typeof p === "string" ? p : p.userName ?? p.name ?? p
                    );
                    addParticipant(myName, true);
                    ids.forEach((id) => addParticipant(id, false));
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

                    if (action === "start" || action === "stop") {
                        setIsRecording(action === "start");
                        console.log(`[STT] ${name}님이 녹음 ${action === "start" ? "시작" : "중지"}`);
                    }
                    break;
                }

                case "roomClosed": {
                    const reason = parsed?.message || "호스트가 회의를 종료했습니다.";
                    handleServerRoomClosed(reason);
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
        [addParticipant, removeParticipant, myName, ensureNickname, handleServerRoomClosed]
    );

    const joinRoom = useCallback(() => {
        if (hasLeftRoom) {
            console.log("🚪 방을 이미 나간 상태입니다. WebSocket 재연결을 시도하지 않습니다.");
            return;
        }

        if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
            console.warn("⏳ WebSocket 아직 연결 안됨. 재시도 중...");
            if (joinRoomTimeoutRef.current) {
                clearTimeout(joinRoomTimeoutRef.current);
            }
            joinRoomTimeoutRef.current = setTimeout(joinRoom, 500);
            return;
        }
        ensureNickname(myName);
        sendMessage({
            id: "joinRoom",
            userId: myName,
            meetingId: roomName,
        });
    }, [ensureNickname, myName, roomName, sendMessage, hasLeftRoom]);

    useEffect(() => {
        const ws = new WebSocket(WS_URL);
        wsRef.current = ws;
        ws.onmessage = handleMessage;
        ws.onerror = (err) => console.error("WebSocket error:", err);
        ws.onclose = (ev) => {
            console.warn("🔌 WebSocket closed", ev?.code, ev?.reason);
            if (!roomClosed) {
                handleServerRoomClosed(ev?.reason || "연결이 종료되었습니다.");
            }
        };

        window.onbeforeunload = () => {
            if (ws) ws.close();
            return undefined;
        };
        return () => {
            if (joinRoomTimeoutRef.current) {
                clearTimeout(joinRoomTimeoutRef.current);
                joinRoomTimeoutRef.current = null;
            }

            if (ws) ws.close();
            return undefined;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [handleServerRoomClosed, roomClosed]);

    // Python CV 서버 연결 및 영상 전송
    useEffect(() => {
        if (cameraOn && !hasLeftRoom) {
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
    }, [cameraOn, connectCvServer, disconnectCvServer, cvWsReconnecting, hasLeftRoom]);

    // 카메라가 켜져있고 CV 서버에 연결되면 영상 전송 시작
    useEffect(() => {
        if (cvWsConnected && cameraOn && !hasLeftRoom) {
            sendVideoFrame();
        }
    }, [cvWsConnected, cameraOn, sendVideoFrame, hasLeftRoom]);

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
        isRecording,
        sttCooldown,
        hasLeftRoom
    };
}