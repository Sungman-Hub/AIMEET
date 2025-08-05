import React, { useRef, useState, useEffect } from "react";
import MeetingTools from "../components/MeetingTools";
const participants = Array.from({ length: 15 }, (_, i) => ({
  id: i + 1,
  name: `Participant ${i + 1}`,
}));

const Test2 = ({ sharedParticipantId }) => {
  const [visibleStartIdx, setVisibleStartIdx] = useState(0);
  const [visibleCount, setVisibleCount] = useState(4);
  const [sharing, setSharing] = useState(false);

  const localVideoRef = useRef(null);
  const pcRef = useRef(null);

  useEffect(() => {
    const userAcessToken = localStorage.getItem("accessToken");
    const socket = new WebSocket(
      `wss://i13a503.p.ssafy.io:3001/groupcall?token=${userAcessToken}`
    );
    socket.onopen = async function () {
      console.log("✅ 연결됨!");

      // 마이크/카메라 허용 요청
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: false,
      });

      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
      }

      // 3. peer connection 생성
      const peer = new RTCPeerConnection();

      // 4. stream의 트랙을 peer connection에 추가
      stream.getTracks().forEach((track) => {
        peer.addTrack(track, stream);
      });

      // 5. SDP offer 생성
      const offer = await peer.createOffer();

      // 6. 생성한 offer를 로컬에 등록
      await peer.setLocalDescription(offer);

      // 7. 이제 이 offer를 WebSocket 등을 통해 서버에 전송해야 함
      console.log("📡 SDP Offer 생성 완료:", offer.sdp);

      // 저장
      pcRef.current = peer;
      socket.send(
        JSON.stringify({
          id: "joinRoom",
          meetingId: 25,
          sdpOffer: offer.sdp,
        })
      );
    };
    socket.onmessage = (msg) => {
      const data = JSON.parse(msg.data);
      switch (data.id) {
        case "startCommunication":
          // 상대방의 sdpAnswer 받아서 연결 완료 처리
          break;
        case "iceCandidate":
          // 상대방의 ICE Candidate 수신
          break;
        case "receiveVideoAnswer":
          // 내 영상에 대한 응답
          break;
      }
    };
    const handleResize = function () {
      const width = window.innerWidth;
      if (width > 1200) setVisibleCount(4);
      else if (width > 800) setVisibleCount(3);
      else if (width > 500) setVisibleCount(2);
      else setVisibleCount(1);
    };

    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const sharedParticipant = participants.find(
    (p) => p.id === sharedParticipantId
  );
  const nonSharedParticipants = participants.filter(
    (p) => p.id !== sharedParticipantId
  );
  const visibleParticipants = nonSharedParticipants.slice(
    visibleStartIdx,
    visibleStartIdx + visibleCount
  );

  const scrollLeft = () => {
    setVisibleStartIdx(Math.max(0, visibleStartIdx - visibleCount));
  };

  const scrollRight = () => {
    setVisibleStartIdx(
      Math.min(
        nonSharedParticipants.length - visibleCount,
        visibleStartIdx + visibleCount
      )
    );
  };

  if (sharing) {
    //if (!isSharing) {
    return (
      <div className="grid grid-cols-4 grid-rows-4 gap-4 p-4">
        {participants.slice(0, Math.min(16, participants.length)).map((p) => (
          <div
            key={p.id}
            className="w-full aspect-video bg-gray-300 rounded-xl flex items-center justify-center text-lg font-bold"
          >
            {p.name}
          </div>
        ))}
        <MeetingTools sharing={sharing} setSharing={setSharing} />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full w-full p-4 gap-4">
      {/* 위: 작은 참가자 슬라이드 */}
      <div className="flex items-center justify-center gap-4 relative">
        {visibleStartIdx > 0 && (
          <button
            onClick={scrollLeft}
            className="absolute left-0 px-2 py-1 bg-white border rounded-full shadow"
          >
            ◀
          </button>
        )}

        <div className="flex gap-4 overflow-hidden">
          {visibleParticipants.map((p) => (
            <div
              key={p.id}
              className="w-[150px] h-[100px] bg-gray-300 rounded-xl flex items-center justify-center text-sm font-medium"
            >
              {p.name}
            </div>
          ))}
        </div>

        {visibleStartIdx + visibleCount < nonSharedParticipants.length && (
          <button
            onClick={scrollRight}
            className="absolute right-0 px-2 py-1 bg-white border rounded-full shadow"
          >
            ▶
          </button>
        )}
      </div>

      {/* 아래: 공유자 화면 */}
      <div className="flex-grow flex items-center justify-center">
        <div className="w-[60%] aspect-video bg-black text-white rounded-2xl flex items-center justify-center text-xl font-bold">
          {sharedParticipant?.name}'s Screen
        </div>
      </div>
      <MeetingTools sharing={sharing} setSharing={setSharing} />
    </div>
  );
};

export default Test2;
