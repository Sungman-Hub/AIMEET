// src/components/Modal.jsx
import React from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

const Modal = ({
  title,
  onClose,
  children,
  zClass = "z-[1100]",        // 기본 z-index (일반 모달)
  className = "",
  closeOnBackdrop = true,     // 배경 클릭 닫기 여부
  backdropClass = "bg-black/40",
  panelClass = "w-[500px]",   // 사이즈 커스터마이즈용
}) => {
  return createPortal(
    <div className={`fixed inset-0 ${zClass} flex items-center justify-center`}>
      {/* Backdrop */}
      <div
        className={`absolute inset-0 ${backdropClass}`}
        onClick={closeOnBackdrop ? onClose : undefined}
        aria-hidden="true"
      />
      {/* Panel */}
      <div className={`relative ${panelClass} rounded-xl bg-white p-6 shadow-xl border border-teamColor ${className}`}>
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

        {/* 본문 */}
        {children}
      </div>
    </div>,
    document.body
  );
};

export default Modal;
