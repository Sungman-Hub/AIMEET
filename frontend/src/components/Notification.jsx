const Notification = () => {
  const notifications = [
    "5분 뒤 ○○팀에서 회의가 시작됩니다.",
    "○○ 팀에 참가요청이 있습니다.",
    "○○ 팀에서 회의가 생성 되었습니다.",
    "○○ 팀에서 내보내졌습니다.",
    "○○ 팀에서 △△회의가 삭제 되었습니다.",
    "안녕",
  ];

  return (
    <div className="rounded-t-2xl rounded-b-2xl border border-teamColor shadow-lg w-[420px] bg-white overflow-hidden">
      {/* 헤더 */}
      <div className="flex justify-between items-center px-6 py-4 bg-white border-b">
        <h2 className="text-xl font-bold">알림</h2>
        <button className="text-gray-400 text-sm">모두 읽기</button>
      </div>

      {/* 알림 목록 */}
      <div className="bg-[#F7F8F9] space-y-4 px-4 py-6">
        {notifications.map((text, idx) => (
          <div
            key={idx}
            className="bg-white rounded-lg px-5 py-4 text-sm text-black"
          >
            {text}
          </div>
        ))}
      </div>
    </div>
  );
};

export default Notification;
