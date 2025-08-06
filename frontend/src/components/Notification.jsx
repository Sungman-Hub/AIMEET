import axios from "@/apis/axiosInstance.js";
import { useState } from "react";
import { useAuth } from "../contexts/AuthContext";

const Notification = () => {
  const { notifications, setNotifications } = useAuth();

  const noti = [
    "5분 뒤 ○○팀에서 회의가 시작됩니다.",
    "○○ 팀에 참가요청이 있습니다.",
    "○○ 팀에서 회의가 생성 되었습니다.",
    "○○ 팀에서 내보내졌습니다.",
    "○○ 팀에서 △△회의가 삭제 되었습니다.",
    "안녕",
  ];

  const readAll = async function () {
    await axios({
      method: "PATCH",
      url: "notifications/read-all",
    })
      .then((res) => {
        setNotifications([]);
        console.log(res);
      })
      .catch((err) => console.log("에러발생", err));
  };

  const readNotification = async function (notificationId) {
    axios({
      method: "PATCH",
      url: `/notifications/${notificationId}/read`,
    }).then((res) => {
      setNotifications((prev) =>
        prev.filter((n) => n.id !== notificationId)
      );
    });
  };
  return (
    <div className="absolute top-6 right-0 z-50 rounded-3xl border border-teamColor shadow-lg w-[420px] bg-white overflow-hidden">
      {/* 헤더 */}
      <div className="flex justify-between items-center px-6 py-4 bg-white border-b">
        <h2 className="text-xl font-bold">알림</h2>
        <p className="cursor-pointer text-gray-400 text-sm" onClick={readAll}>
          모두 읽기
        </p>
      </div>

      {/* 알림 목록 */}
      <div className="bg-[#F7F8F9] space-y-4 px-4 py-6">
        {notifications.length === 0 ? (
          <p className="text-center text-gray-400 text-sm">알림이 없습니다.</p>
        ) : (
          notifications.map((notification) => (
            <div
              key={notification.id}
              className="bg-white rounded-lg px-5 py-4 text-sm text-black cursor-pointer"
              onClick={() => readNotification(notification.id)}
            >
              {notification.message}
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default Notification;
