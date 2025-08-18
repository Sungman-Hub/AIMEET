import React from "react";
import PlusIcon from "@/assets/icon/PlusIcon.jsx";

const PlusButton = ({ onClick }) => {
  return (
    <button
      onClick={onClick}
      className="w-12 h-12 rounded-full bg-[#A593E0] hover:bg-[#8c7bcf] flex items-center justify-center transition-all duration-200 shadow-md hover:scale-105"
      aria-label="그룹 생성"
    >
      <PlusIcon size={48} color="white" />
    </button>
  );
};

export default PlusButton;
