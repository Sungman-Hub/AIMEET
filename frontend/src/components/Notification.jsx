import axios from "@/apis/axiosInstance.js";
import { useState } from "react";
import { useAuth } from "../contexts/AuthContext";

const formatKST = (ts) => {
  if (!ts) return "";
  const d = new Date(ts);
  if (isNaN(d)) return "";
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  const hour = String(d.getHours()).padStart(2, "0");
  const minute = String(d.getMinutes()).padStart(2, "0");
  return `${month}/${day} ${hour}:${minute}`;
};

const Notification = () => {
  const { notifications, setNotifications } = useAuth();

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
      setNotifications((prev) => prev.filter((n) => n.id !== notificationId));
    });
  };

  return (
    <div className="absolute top-8 right-0 z-50 rounded-3xl border border-teamColor shadow-lg w-[420px] bg-white overflow-hidden">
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
          notifications.map((notification) => {
            const created =
              notification.createdAt ??
              notification.created_at ??
              notification.createdat;
            return (
              <div
                key={notification.id}
                className="bg-white rounded-lg px-5 py-4 text-sm text-black cursor-pointer relative"
                onClick={() => readNotification(notification.id)}
              >
                {/* 메시지 */}
                <div className="pr-16">{notification.message}</div>

                {/* 시간 (우하단) */}
                <span className="absolute bottom-2 right-3 text-[11px] text-gray-400">
                  {formatKST(created)}
                </span>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default Notification;
