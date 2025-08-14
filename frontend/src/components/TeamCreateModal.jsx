// components/TeamCreateModal.jsx
import React, { useState, useEffect } from "react";
import Modal from "@/components/Modal";
import TextField from "@/components/TextField";
import Textarea from "@/components/TextArea";
import { Button } from "@/components/Button";
import axios from "@/apis/axiosInstance";
import { ensureMyTeams } from "@/utils/myTeamsStore";
import ReactSelect from "react-select";
import { useNavigate } from "react-router-dom";
import CooldownButton from "@/components/CooldownButton";

/* ───────── 공통 상수/유틸 ───────── */
const MAX_IMG_MB = 5;

// 이미지 포맷 스니핑(매직 넘버) - jpeg/png/gif/webp 판별
async function sniffImageType(file) {
  const buf = new Uint8Array(await file.slice(0, 16).arrayBuffer());

  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpeg";

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  )
    return "png";

  // GIF: "GIF87a" or "GIF89a"
  if (
    buf[0] === 0x47 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x38 &&
    (buf[4] === 0x39 || buf[4] === 0x37) &&
    buf[5] === 0x61
  )
    return "gif";

  // WebP: "RIFF" .... "WEBP"
  if (
    buf[0] === 0x52 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x46 &&
    buf[8] === 0x57 &&
    buf[9] === 0x45 &&
    buf[10] === 0x42 &&
    buf[11] === 0x50
  )
    return "webp";

  return null;
}

/* ★ 초기 상태 분리 */
const initialForm = {
  name: "",
  category: "",
  description: "",
  profileImage: null,
  maxMembers: 10,
};

const TeamCreateModal = ({ isOpen, onClose, onTeamCreated }) => {
  // form 상태
  const [form, setForm] = useState(initialForm);

  // 입력 핸들러
  const handleChange = (field, value) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  // 팀 이름: 한글(완성형+자모)/영문/숫자/공백만 허용, 앞 공백 금지
  const handleNameChange = (e) => {
    let v = e.target.value;
    // 허용: 영문, 숫자, 한글(가-힣+ㄱ-ㅎ+ㅏ-ㅣ), 공백
    v = v.replace(/[^a-zA-Z0-9가-힣ㄱ-ㅎㅏ-ㅣ ]/g, "");
    // 입력 중 선행 공백 제거 (앞 공백 허용 안 함)
    v = v.replace(/^\s+/, "");
    handleChange("name", v);
  };

  // 파일 업로드: 5MB 제한 + 헤더 검사
  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > MAX_IMG_MB * 1024 * 1024) {
      alert(`프로필 이미지는 ${MAX_IMG_MB}MB 이하만 가능합니다.`);
      e.target.value = "";
      return;
    }

    const detected = await sniffImageType(file);
    const allowed = ["jpeg", "png", "gif", "webp"];
    if (!detected || !allowed.includes(detected)) {
      alert(
        "PNG/JPG/JPEG/GIF/WEBP 형식의 올바른 이미지 파일만 업로드할 수 있습니다."
      );
      e.target.value = "";
      return;
    }

    // (선택) 실제 디코딩 가능 여부까지 확인
    try {
      await new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
          URL.revokeObjectURL(img.src);
          resolve();
        };
        img.onerror = () => {
          URL.revokeObjectURL(img.src);
          reject();
        };
        img.src = URL.createObjectURL(file);
      });
    } catch {
      alert("손상되었거나 지원하지 않는 이미지입니다.");
      e.target.value = "";
      return;
    }

    handleChange("profileImage", file);
  };

  // 필수 값 체크 (이름/카테고리/설명)
  const isFilled = form.name.trim() && form.category && form.description.trim();

  // userId 가져오기
  const userId = localStorage.getItem("userId");

  // navigate 설정
  const navigate = useNavigate();

  /* ★ 모달이 닫힐 때 상태 초기화 */
  useEffect(() => {
    if (!isOpen) setForm(initialForm);
  }, [isOpen]);

  /* 팀 생성 API 호출 */
  const handleCreateTeam = async () => {
    if (!isFilled) return;

    try {
      const team = {
        name: form.name.trim(), // 앞뒤 공백 제거
        category: form.category,
        description: form.description.trim(), // 앞뒤 공백 제거
        maxMembers: Number(form.maxMembers),
      };

      const fd = new FormData();
      fd.append(
        "team",
        new Blob([JSON.stringify(team)], { type: "application/json" })
      );

      if (form.profileImage) {
        fd.append("teamImage", form.profileImage);
      }

      const { data } = await axios.post("/teams", fd); // Content-Type은 axios가 자동 설정
      setForm(initialForm);
      await ensureMyTeams(userId);
      onClose();
      onTeamCreated?.();
      navigate(`/teams/${data.teamId}`);
    } catch (err) {
      console.error("팀 생성 실패:", err.response?.data || err.message);
    }
  };

  if (!isOpen) return null;

  // 숫자 유효성 유틸
  const isDigits = (v) => /^\d+$/.test(v); // 숫자만
  const handleMaxMembersChange = (e) => {
    const v = e.target.value;
    if (v === "") {
      handleChange("maxMembers", "");
      return;
    }
    if (!isDigits(v) || v.length > 2) return; // 최대 2자리
    const n = Number(v);
    if (n > 10) return;
    handleChange("maxMembers", v);
  };

  const handleMaxMembersBlur = () => {
    const raw = form.maxMembers;
    if (raw === "") {
      handleChange("maxMembers", 2);
      return;
    }
    const n = Number(raw);
    if (Number.isNaN(n) || n < 2) handleChange("maxMembers", 2);
  };

  const preventWheelChange = (e) => e.currentTarget.blur();

  const categoryOptions = [
    { value: "BUSINESS", label: "비즈니스" },
    { value: "SELF-DEV", label: "자기개발" },
    { value: "HOBBY", label: "취미" },
    { value: "SOCIAL", label: "소셜" },
  ];

  const selectStyles = {
    control: (base, state) => ({
      ...base,
      borderRadius: 9,
      minHeight: 48,
      height: 48,
      backgroundColor: "#fff",
      fontSize: 14,
      borderColor: state.isFocused ? "#af97f9ff" : "#ccc0efff",
      boxShadow: state.isFocused ? "0 0 0 2px rgba(167,139,250,0.35)" : "none",
      ":hover": { borderColor: state.isFocused ? "#8B5CF6" : "#C8B6FF" },
    }),
    valueContainer: (base) => ({ ...base, padding: "0 12px" }),
    indicatorsContainer: (base) => ({ ...base, paddingRight: 8 }),
    indicatorSeparator: () => ({ display: "none" }),
    placeholder: (base) => ({ ...base, color: "#9CA3AF" }),
    singleValue: (base) => ({ ...base, color: "#111827" }),
    menuPortal: (base) => ({ ...base, zIndex: 1400 }),
    menu: (base) => ({
      ...base,
      borderRadius: 12,
      border: "1px solid #E5E7EB",
      overflow: "hidden",
      boxShadow: "0 8px 16px rgba(0,0,0,0.08)",
    }),
    option: (base, state) => ({
      ...base,
      fontSize: 14,
      padding: "10px 12px",
      cursor: "pointer",
      backgroundColor: state.isSelected
        ? "#F3F0FF"
        : state.isFocused
        ? "#F7F7FD"
        : "#fff",
      color: state.isSelected ? "#6842ff" : "#111827",
    }),
  };

  const DESC_MAX = 150;

  return (
    <Modal
      title={
        <div className="flex flex-col items-center mb-3">
          <span className="mt-2 text-xl font-bold">팀 생성</span>
        </div>
      }
      onClose={() => {
        setForm(initialForm);
        onClose();
      }}
    >
      <div className="flex flex-col gap-4">
        {/* 팀 이름 */}
        <TextField
          label="팀 이름 (최대 15자)"
          placeholder="팀 이름을 입력하세요"
          maxLength={15}
          value={form.name}
          onChange={handleNameChange} // ← 이름 입력 제한
        />

        {/* 카테고리 */}
        <label className="h-1 text-sm font-medium text-[#6B6B6B]">
          카테고리
        </label>
        <ReactSelect
          instanceId="team-category"
          options={categoryOptions}
          value={categoryOptions.find((o) => o.value === form.category) ?? null}
          onChange={(opt) => handleChange("category", opt?.value ?? "")}
          placeholder="카테고리를 선택하세요"
          menuPortalTarget={document.body}
          styles={selectStyles}
          components={{ IndicatorSeparator: () => null }}
        />

        {/* 최대 인원 */}
        <TextField
          label="최대 인원 (2~10명)"
          type="number"
          min={2}
          max={10}
          step={1}
          inputMode="numeric"
          value={String(form.maxMembers ?? "")}
          onChange={handleMaxMembersChange}
          onBlur={handleMaxMembersBlur}
          onWheel={preventWheelChange}
        />

        {/* 팀 설명 */}
        <Textarea
          label="팀 설명"
          placeholder="팀에 대해 소개해주세요"
          maxLength={DESC_MAX}
          value={form.description}
          onChange={(e) =>
            handleChange("description", e.target.value.slice(0, DESC_MAX))
          }
          className="resize-none h-28"
        />
        <div className="mt-1 text-right text-xs text-gray-400">
          {form.description.length}/{DESC_MAX}
        </div>

        {/* 프로필 사진 */}
        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium text-[#6B6B6B]">
            팀 프로필 사진
          </label>
          <label className="flex items-center gap-2 cursor-pointer text-sm border border-[#C9BFFB] rounded-md px-3 py-2 w-fit hover:bg-[#f6f4ff]">
            <span className="text-[#6B6B6B]">파일 선택</span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif" // 허용 MIME 힌트
              className="hidden"
              onChange={handleFileChange} // ← 5MB + 헤더 검사
            />
            {form.profileImage && (
              <span className="text-[#444]">{form.profileImage.name}</span>
            )}
          </label>
          <p className="text-gray-400 mt-1 text-xs">
            허용 확장자 : "jpg", "jpeg", "png", "webp" / 5MB 이하
          </p>
        </div>

        {/* 제출 버튼 */}
        <CooldownButton
          variant={isFilled ? "lavender" : "gray"}
          disabled={!isFilled}
          className="w-full mt-2"
          onClick={handleCreateTeam}
        >
          팀 생성
        </CooldownButton>
      </div>
    </Modal>
  );
};

export default TeamCreateModal;
