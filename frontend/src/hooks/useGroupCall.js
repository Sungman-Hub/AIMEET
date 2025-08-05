// src/hooks/useGroupCall.js
import * as kurentoUtils from "@/lib/kurento-utils/lib/index.js";

// src/hooks/useGroupCall.js
import React, { useRef, useState } from "react";
const { WebRtcPeer } = kurentoUtils;

export function useGroupCall(roomId, userName) {
    const ws = useRef(null);
    const peers = useRef({});        // name → WebRtcPeer
    const videos = useRef({});        // name → React.RefObject<HTMLVideoElement>
    const [remotes, setRemotes] = useState([]); // [{name, ref}]

    const token = localStorage.getItem("accessToken");
    const WS_URL = `wss://i13a503.p.ssafy.io:3001/groupcall?token=${token}`;

    /* -------------------------------------------------- */
    /* 1) 방 입장 */
    /* -------------------------------------------------- */
    const join = async (localVideoElem) => {
        /* 1-A. WebSocket 연결 */
        ws.current = new WebSocket(WS_URL);
        ws.current.onerror = (error) => {
            console.log("Error has occured:", error);
        };
        ws.current.addEventListener("message", handle);
        await new Promise(res => ws.current.addEventListener("open", res)); // ⑤

        /* 1-B. 로컬 미디어 */
        const stream = await navigator.mediaDevices
            .getUserMedia({ video: true, audio: true });

        /* 1-C. Send-only Peer  */
        const sendPeer = WebRtcPeer.WebRtcPeerSendonly(
            { localVideo: localVideoElem, mediaStream: stream },
            (err) => err && console.error(err)
        );
        /* ICE → 서버 전달 (4) */
        sendPeer.on("icecandidate", ({ candidate }) =>
            send({ id: "onIceCandidate", candidate })
        );

        sendPeer.generateOffer((err, sdpOffer) => {
            if (err) return console.error(err);
            send({ id: "joinRoom", roomId, name: userName, sdpOffer });
        });

        peers.current[userName] = sendPeer;
    };

    /* -------------------------------------------------- */
    /* 2) 서버 메시지 */
    /* -------------------------------------------------- */
    const handle = ({ data }) => {
        const msg = JSON.parse(data);
        switch (msg.id) {
            case "existingParticipants":
                msg.data.forEach(startRecvOnly);               // 이미 있던 사람
                peers.current[userName].processAnswer(msg.sdpAnswer);
                break;

            case "newParticipantArrived":
                startRecvOnly(msg.name);                       // 새로 입장
                break;

            case "receiveVideoAnswer":
                peers.current[msg.name]?.processAnswer(msg.sdpAnswer);
                break;

            case "iceCandidate":
                peers.current[msg.name]?.addIceCandidate(msg.candidate);
                break;

            default:
                console.warn("🚧 Unknown msg", msg);
        }
    };

    /* -------------------------------------------------- */
    /* 3) Recv-only Peer 생성 */
    /* -------------------------------------------------- */
    const startRecvOnly = (name) => {
        const ref = React.createRef();
        videos.current[name] = ref;                        // ③ (a)

        setRemotes((prev) => [...prev, { name, ref }]);   // UI 렌더

        // DOM 붙은 뒤 마이크로태스크에서 실행
        queueMicrotask(() => {
            const peer = WebRtcPeer.WebRtcPeerRecvonly(
                { remoteVideo: ref.current },
                (err) => err && console.error(err)
            );

            peer.on("icecandidate", ({ candidate }) =>
                send({ id: "onIceCandidate", candidate })
            );

            peer.generateOffer((err, sdpOffer) => {
                if (err) return console.error(err);
                send({ id: "receiveVideoFrom", sender: name, sdpOffer });
            });

            peers.current[name] = peer;
        });
    };

    /* -------------------------------------------------- */
    /* 4) 공통 전송 유틸 */
    /* -------------------------------------------------- */
    const send = (payload) =>
        ws.current && ws.current.readyState === 1 && ws.current.send(JSON.stringify(payload));

    return { join, remotes };
}
