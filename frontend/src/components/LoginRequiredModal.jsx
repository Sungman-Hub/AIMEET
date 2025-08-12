// src/components/LoginRequiredModal.jsx
import LockIcon from "@/assets/icon/lock_icon.png";
import { openLoginModal } from "@/utils/loginModalBus";

export default function LoginRequiredModal({ open, onClose, onLogin,}) {
  if (!open) return null;

  const handleLogin = () => {
    if (typeof onLogin === "function") onLogin();
    else openLoginModal(); // 이벤트 버스로 헤더 모달 오픈
  };

  return (
    <div
      className="fixed inset-0 z-[1000] flex items-center justify-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-required-title"
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-gray-500/75" aria-hidden="true" />

      {/* Modal */}
      <div className="relative bg-white rounded-xl overflow-hidden shadow-xl w-full max-w-lg mx-4">
        <div className="px-5 py-8 flex flex-col items-center text-center">
          {/* 아이콘 + LOGIN */}
          <div className="flex flex-col items-center gap-2">
            <img src={LockIcon} alt="잠금 아이콘" className="w-14 h-14" />
            <span className="text-xl font-bold">LOGIN</span>
          </div>

          {/* 설명 텍스트 */}
          <p id="login-required-title" className="mt-3 text-sm text-gray-600" >
            로그인이 필요한 서비스입니다.
          </p>
        </div>

        {/* 버튼 영역 */}
        <div className="bg-gray-50 px-5 py-4 flex justify-center gap-3">
          <button
            type="button"
            onClick={handleLogin}
            className="inline-flex justify-center rounded-md px-5 py-2 text-sm font-semibold text-white bg-purple-600 hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500"
          >
            로그인
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex justify-center rounded-md px-5 py-2 text-sm font-semibold border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
          >
            취소
          </button>
        </div>
      </div>
    </div>
  );
}
