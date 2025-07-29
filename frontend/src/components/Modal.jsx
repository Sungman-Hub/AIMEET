import React from "react";
import { X } from "lucide-react";

const Modal = ({ title, onClose, children }) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="relative w-[500px] rounded-xl bg-white p-6 shadow-xl border border-teamColor">
        {/* 닫기 버튼 */}
        <button
          onClick={onClose}
          className="absolute right-4 top-4 text-gray-400 hover:text-gray-600"
          aria-label="닫기"
        >
          <X className="h-5 w-5 bg-white" />
        </button>

        {/* 제목 */}
        {title && <h2 className="mb-4 text-lg font-bold">{title}</h2>}

        {/* 본문 영역 */}
        {children}
      </div>
    </div>
  );
};

export default Modal;
