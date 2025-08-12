// src/components/LoginRequiredModal.jsx
import Modal from "@/components/Modal";
import { Button } from "@/components/Button";
import LockIcon from "@/assets/icon/lock_icon.png";
import { openLoginModal } from "@/utils/loginModalBus";

export default function LoginRequiredModal({ open, onClose, onLogin }) {
  if (!open) return null;

  const handleLogin = () => {
    if (typeof onLogin === "function") onLogin();
    else openLoginModal(); // 헤더 로그인 모달 열기
  };

  return (
    <Modal
      onClose={onClose}
      // Modal의 기본값을 그대로 사용해서 톤 통일
      // zClass="z-[1100]"          // 필요시 조정
      // backdropClass="bg-black/40" // 필요시 조정
      closeOnBackdrop={false}        // 바깥 클릭으로 닫히지 않게
      panelClass="w-[500px]"         // 기본 패널 폭 유지
    >
      <div className="flex flex-col items-center text-center py-2">
        <img src={LockIcon} alt="잠금 아이콘" className="w-14 h-14" />
        <span className="text-xl font-bold mt-2">LOGIN</span>
        <p className="mt-2 text-sm text-gray-600">로그인이 필요한 서비스입니다.</p>
      </div>

      <div className="mt-6 flex justify-center gap-2">
        <Button variant="lavender" onClick={handleLogin}>로그인</Button>
        <Button variant="gray" onClick={onClose}>취소</Button>
      </div>
    </Modal>
  );
}
