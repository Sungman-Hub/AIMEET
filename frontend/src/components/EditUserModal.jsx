// components/EditUserModal.jsx
import { createPortal } from "react-dom";
import { useRef, useState } from "react";
import { Button } from "./Button";
import defaultProfile from "@/assets/icon/logo_purple.svg";
import axios from "@/apis/axiosInstance";

const EditUserModal = ({ userData, onClose, onUpdate }) => {
  const [form, setForm] = useState({
    nickname: userData.nickname,
    previewImage: userData.profileImage,
    file: null,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [nickStatus, setNickStatus] = useState(null);
  const [nicknameAvailable, setNicknameAvailable] = useState(true);
  const defaultNickname = useRef(userData.nickname);
  const fileInputRef = useRef(null);

  const isNicknameValid = form.nickname.trim().length >= 2;

  const handleNicknameCheck = async () => {
    if (!isNicknameValid) {
      setError("닉네임을 입력하세요.");
      return;
    }

    setError("");
    setLoading(true);
    try {
      const res = await axios.get(`/users/check-nickname?nickname=${encodeURIComponent(form.nickname)}`);
      if (res.data.available) {
        setNicknameAvailable(true);
        setNickStatus("ok");
      } else {
        setNicknameAvailable(false);
        setNickStatus("dup");
        setError("이미 사용 중인 닉네임입니다.");
      }
    } catch {
      setError("확인 중 오류 발생");
    } finally {
      setLoading(false);
    }
  };

  const handleUserUpdate = async () => {
    const userId = localStorage.getItem("userId");
    const formData = new FormData();
    formData.append("user", JSON.stringify({ nickname: form.nickname, deleteProfileImage: false }));
    if (form.file) formData.append("profileImage", form.file);

    try {
      const res = await axios.patch(`/users/${userId}`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      alert("수정 완료!");
      onUpdate(res.data);
      onClose();
    } catch (err) {
      console.error("업데이트 실패", err);
      alert("수정 실패");
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-50 bg-black/30 flex justify-center items-center">
      <div className="bg-white p-6 rounded-xl shadow-lg w-[400px] relative">
        <button className="absolute top-3 right-3 text-gray-500" onClick={onClose}>✕</button>

        <div className="flex flex-col items-center">
          <img
            src={form.previewImage || defaultProfile}
            alt="프로필"
            className="w-24 h-24 rounded-full object-cover mb-3"
          />
          <Button size="sm" variant="lavender" onClick={() => fileInputRef.current.click()}>
            이미지 변경
          </Button>
          <input
            type="file"
            accept="image/*"
            className="hidden"
            ref={fileInputRef}
            onChange={(e) => {
              const file = e.target.files[0];
              if (file) {
                setForm({ ...form, previewImage: URL.createObjectURL(file), file });
              }
            }}
          />

          <div className="w-full mt-4">
            <input
              type="text"
              className="border rounded w-full px-3 py-2"
              value={form.nickname}
              onChange={(e) => {
                const value = e.target.value;
                setForm({ ...form, nickname: value });
                setNicknameAvailable(defaultNickname.current === value);
              }}
            />
            <div className="flex justify-between mt-2">
              <Button
                size="sm"
                variant={nicknameAvailable ? "gray" : "lavender"}
                onClick={handleNicknameCheck}
                disabled={!isNicknameValid}
              >
                {loading ? "확인 중…" : "중복 확인"}
              </Button>
              {error && <span className="text-red-500 text-sm">{error}</span>}
              {nickStatus === "ok" && <span className="text-green-500 text-sm">사용 가능 ✓</span>}
            </div>
          </div>

          <div className="flex gap-2 mt-6 w-full">
            <Button variant="lavender" className="flex-1" onClick={handleUserUpdate}>
              수정 완료
            </Button>
            <Button variant="outline" className="flex-1" onClick={onClose}>
              취소
            </Button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default EditUserModal;
