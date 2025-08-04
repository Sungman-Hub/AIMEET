import React, { useState, useEffect } from "react";

const participants = Array.from({ length: 20 }, (_, i) => ({
  id: i + 1,
  name: `Participant ${i + 1}`,
}));

const Test2 = ({ isSharing, sharedParticipantId }) => {
  const [visibleStartIdx, setVisibleStartIdx] = useState(0);
  const [visibleCount, setVisibleCount] = useState(4);

  useEffect(() => {
    const handleResize = () => {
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

  if (!isSharing) {
    //if (!isSharing) {
    return (
      <div className="grid grid-cols-4 grid-rows-4 gap-4 p-4">
        {participants.slice(0, 16).map((p) => (
          <div
            key={p.id}
            className="w-full aspect-video bg-gray-300 rounded-xl flex items-center justify-center text-lg font-bold"
          >
            {p.name}
          </div>
        ))}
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
        <div className="w-[70%] aspect-video bg-black text-white rounded-2xl flex items-center justify-center text-xl font-bold">
          {sharedParticipant?.name}'s Screen
        </div>
      </div>
    </div>
  );
};

export default Test2;
