/* eslint-disable no-console */
import * as kurentoUtils from "@/lib/kurento-utils/lib/index.js";
import React, { useRef, useState } from "react";

const { WebRtcPeer } = kurentoUtils;

/**
 * Kurento-기반 그룹콜 훅
 * @param {string|number} meetingId   – URL :meetingId (백엔드 방 ID)
 * @param {string}        userName    – 현재 사용자 닉네임
 */
function safeProcessAnswer(peer, sdpAnswer) {
    if (!peer) return;
    const pc = peer.peerConnection;
    if (pc && pc.signalingState === "stable") {
        console.warn("[SKIP] duplicate processAnswer – state:", pc.signalingState);
        return;
    }
    peer.processAnswer(sdpAnswer);
}

export function useGroupCall(meetingId, userName) {
    /* ---------- 내부 레퍼런스 ---------- */
    const ws = useRef(null);           // WebSocket
    const peers = useRef({});          // name → WebRtcPeer
    const videos = useRef({});         // name → <video> ref
    const [remotes, setRemotes] = useState([]); // [{ name, ref }]

    /* ---------- WebSocket URL ---------- */
    const token = localStorage.getItem("accessToken");
    const WS_URL = `wss://i13a503.p.ssafy.io:3001/groupcall?token=${token}`;

    /* -------------------------------------------------- */
    /* 1) 방 입장                                              */
    /* -------------------------------------------------- */
    const join = async (localVideoElem) => {
        /* 1-A. WebSocket 연결 */
        ws.current = new WebSocket(WS_URL);
        ws.current.onerror = (err) => console.error("WS Error:", err);
        ws.current.onclose = () => console.warn("WS Closed");
        ws.current.onmessage = handleServerMsg;

        await new Promise((res) => ws.current.addEventListener("open", res));

        /* 1-B. 로컬 미디어 획득 */
        const stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: true,
        });

        /* 1-C. Send-only Peer */
        const sendPeer = WebRtcPeer.WebRtcPeerSendonly(
            { localVideo: localVideoElem, mediaStream: stream },
            (err) => err && console.error(err),
        );

        // ICE → 서버 (target 생략 시 백엔드가 send 로 간주)
        sendPeer.on("icecandidate", ({ candidate }) => {
            if (!candidate) return;
            send({
                id: "onIceCandidate",
                candidate: {
                    candidate: candidate.candidate,
                    sdpMid: candidate.sdpMid ?? "0",
                    sdpMLineIndex: candidate.sdpMLineIndex ?? 0,
                },
                // target 생략 시 서버에서 send 로 처리
            });
        });

        // SDP Offer → joinRoom
        sendPeer.generateOffer((err, sdpOffer) => {
            if (err) return console.error(err);
            send({
                id: "joinRoom",
                meetingId: Number(meetingId),
                sdpOffer,
            });
        });

        peers.current[userName] = sendPeer;
    };

    /* -------------------------------------------------- */
    /* 2) 서버 메시지 처리                                     */
    /* -------------------------------------------------- */
    const handleServerMsg = ({ data }) => {
        const msg = JSON.parse(data);

        switch (msg.id) {
            /* 1) 퍼블리셔(내 송신 피어) SDP 답변 */
            case "startResponse": {
                // { id: "startResponse", sdpAnswer }
                const peer = peers.current[userName];
                if (!peer) {
                    console.warn("[WS] startResponse: send peer not found for", userName);
                    return;
                }
                safeProcessAnswer(peer, msg.sdpAnswer);
                break;
            }

            /* 2) 기존 참가자 목록 통지 */
            case "existingParticipants": {
                // { id: "existingParticipants", data: ["Alice", "Bob"] }
                const list = Array.isArray(msg.data) ? msg.data : [];
                console.log("[WS] existingParticipants:", list);
                list.forEach(startRecvOnly);
                break;
            }

            /* 3) 신규 참가자 입장 통지 */
            case "newParticipantArrived": {
                // { id: "newParticipantArrived", userName: "Alice" }
                const name = msg.userName;
                if (!name) {
                    console.warn("[WS] newParticipantArrived: userName missing", msg);
                    break;
                }
                console.log("[WS] newParticipantArrived:", name);
                startRecvOnly(name);
                break;
            }

            /* 4) 특정 송신자에 대한 Recv-only SDP 답변 */
            case "receiveVideoAnswer": {
                // { id: "receiveVideoAnswer", senderName: "Alice", sdpAnswer: "..." }
                const name = msg.senderName;
                const peer = name ? peers.current[name] : null;
                if (!peer) {
                    console.warn("[WS] receiveVideoAnswer: recv peer not found for", name);
                    break;
                }
                safeProcessAnswer(peer, msg.sdpAnswer);
                break;
            }

            /* 5) 서버 → 클라 ICE 후보 전달 */
            case "iceCandidate": {
                // { id: "iceCandidate", candidate: {...} [, senderName: "Alice"] }
                // - senderName 이 있으면 해당 수신 피어(recv)용
                // - 없으면 내 송신 피어(send)용
                const name = msg.senderName || userName;
                const peer = peers.current[name];
                if (!peer) {
                    console.warn("[WS] iceCandidate: peer not found for", name, msg);
                    break;
                }
                try {
                    peer.addIceCandidate(msg.candidate);
                } catch (e) {
                    console.error("[WS] iceCandidate add failed:", e, msg);
                }
                break;
            }

            /* 6) 녹음 상태 브로드캐스트(옵션) */
            case "recordingStarted": {
                console.log("[WS] recordingStarted");
                // TODO: UI 배지/토스트 등 처리
                break;
            }
            case "recordingStopped": {
                console.log("[WS] recordingStopped");
                // TODO: UI 배지/토스트 등 처리
                break;
            }

            /* 7) 에러 브로드캐스트(옵션) */
            case "error": {
                console.error("[WS] error:", msg.message || msg);
                // TODO: 사용자 알림
                break;
            }

            /* 8) 알 수 없는 메시지 */
            default: {
                console.warn("⚠️ Unknown WS msg:", msg);
                break;
            }
        }
    };

    /* -------------------------------------------------- */
    /* 3) Recv-only Peer 생성                                    */
    /* -------------------------------------------------- */
    const startRecvOnly = (name) => {
        if (peers.current[name]) return; // 이미 있음

        const ref = React.createRef();
        videos.current[name] = ref;
        setRemotes((prev) => [...prev, { name, ref }]);

        queueMicrotask(() => {
            const recvPeer = WebRtcPeer.WebRtcPeerRecvonly(
                { remoteVideo: ref.current },
                (err) => err && console.error(err),
            );

            // ICE → 서버 (receive 대상이므로 target, senderName 포함)   ★
            recvPeer.on("icecandidate", ({ candidate }) => {
                if (!candidate) return;
                send({
                    id: "onIceCandidate",
                    candidate: {
                        candidate: candidate.candidate,
                        sdpMid: candidate.sdpMid ?? "0",
                        sdpMLineIndex: candidate.sdpMLineIndex ?? 0,
                    },
                    target: "receive",
                    senderName: name,
                });
            });

            // SDP Offer → receiveVideoFrom (백엔드: senderName)         ★
            recvPeer.generateOffer((err, sdpOffer) => {
                if (err) return console.error(err);
                send({
                    id: "receiveVideoFrom",
                    senderName: name,             // ★
                    sdpOffer,
                });
            });

            peers.current[name] = recvPeer;
        });
    };

    /* -------------------------------------------------- */
    /* 4) send 유틸                                         */
    /* -------------------------------------------------- */
    const send = (payload) =>
        ws.current?.readyState === 1 && ws.current.send(JSON.stringify(payload));

    return { join, remotes };
}
