import React from "react";
import axios from "@/apis/axiosInstance";
import { Link as LinkIcon } from "lucide-react"; 

export default function InviteLinkButton({ teamId }) {
  const handleCopyLink = async () => {
    try {
      const { data } = await axios.post(`/team-members/${teamId}/invite-link`);

      if (!data?.inviteLink) {
        alert("초대 링크를 가져올 수 없습니다.");
        return;
      }

      await navigator.clipboard.writeText(data.inviteLink);
      alert("초대 링크가 복사되었습니다!");
    } catch (err) {
      console.error("초대 링크 복사 실패:", err);
      alert("초대 링크 복사에 실패했습니다.");
    }
  };

  return (
    <button
      onClick={handleCopyLink}
      className="flex items-center gap-1 px-2 py-1 bg-gradient-to-br from-emerald-400 to-teal-500 text-white text-xs rounded-md hover:brightness-95 transition-all"
    >
      <LinkIcon className="h-3 w-3" />
      초대
    </button>
  );
}
