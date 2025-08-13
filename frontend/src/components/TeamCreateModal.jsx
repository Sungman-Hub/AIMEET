// components/TeamCreateModal.jsx
import React, { useState, useEffect } from "react";
import Modal from "@/components/Modal";
import TextField from "@/components/TextField";
import Textarea from "@/components/TextArea";
import Select from "@/components/Select";
import { Button } from "@/components/Button";
import axios from "@/apis/axiosInstance";
import { ensureMyTeams } from "@/utils/myTeamsStore";
import ReactSelect from "react-select";
import { useNavigate } from "react-router-dom";
import CooldownButton from "@/components/CooldownButton";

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

  // 파일 업로드
  const handleFile = (e) => handleChange("profileImage", e.target.files[0]);

  // 필수 값 체크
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
        name: form.name,
        category: form.category,
        description: form.description,
        maxMembers: Number(form.maxMembers),
      };

      const fd = new FormData();
      // 백엔드 @RequestPart("team")가 받도록 JSON을 Blob으로
      fd.append(
        "team",
        new Blob([JSON.stringify(team)], { type: "application/json" })
      );

      // 선택 시에만 파일 파트 추가 (@RequestPart("teamImage"))
      if (form.profileImage) {
        fd.append("teamImage", form.profileImage);
      }

      const { data } = await axios.post("/teams", fd); // Content-Type은 axios가 자동 설정
      setForm(initialForm);
      await ensureMyTeams(userId);
      onClose();
      onTeamCreated();
      navigate(`/teams/${data.teamId}`);
    } catch (err) {
      console.error("팀 생성 실패:", err.response?.data || err.message);
    }
  };

  if (!isOpen) return null;

  // 숫자 유효성 유틸
  const isDigits = (v) => /^\d+$/.test(v); // 숫자만
  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));

  const handleMaxMembersChange = (e) => {
    const v = e.target.value;

    // 1) 빈값 허용 (타이핑 중)
    if (v === "") {
      handleChange("maxMembers", "");
      return;
    }

    // 2) 숫자만 허용, 2자리까지만 (10 이상 허용 위해 2자리)
    if (!isDigits(v) || v.length > 2) return;

    const n = Number(v);
    // 3) 10 초과는 거부(변경하지 않음)
    if (n > 10) return;

    // 4) 통과 → 그대로 반영
    handleChange("maxMembers", v);
  };

  // 포커스가 빠질 때 최소값 보정
  const handleMaxMembersBlur = () => {
    const raw = form.maxMembers;
    if (raw === "") {
      handleChange("maxMembers", 2);
      return;
    }
    const n = Number(raw);
    if (Number.isNaN(n)) {
      handleChange("maxMembers", 2);
      return;
    }
    if (n < 2) handleChange("maxMembers", 2);
  };

  // 스크롤로 값이 바뀌는 것 방지(마우스 휠)
  const preventWheelChange = (e) => e.currentTarget.blur();

  const categoryOptions = [
    { value: "BUSINESS", label: "비즈니스" },
    { value: "SELF-DEV", label: "자기개발" },
    { value: "HOBBY", label: "취미" },
    { value: "SOCIAL", label: "소셜" },
  ];

  // 폼 톤에 맞춘 커스텀 스타일
  const selectStyles = {
    control: (base, state) => ({
      ...base,
      borderRadius: 9,
      minHeight: 48,
      height: 48,
      backgroundColor: "#fff",
      fontSize: 14,
      borderColor: state.isFocused ? "#af97f9ff" /* purple-400 */ : "#ccc0efff",
      boxShadow: state.isFocused ? "0 0 0 2px rgba(167,139,250,0.35)" : "none",
      ":hover": {
        borderColor: state.isFocused ? "#8B5CF6" /* purple-500 */ : "#C8B6FF",
      },
    }),
    valueContainer: (base) => ({ ...base, padding: "0 12px" }),
    indicatorsContainer: (base) => ({ ...base, paddingRight: 8 }),
    indicatorSeparator: () => ({ display: "none" }),
    placeholder: (base) => ({ ...base, color: "#9CA3AF" /* gray-400 */ }),
    singleValue: (base) => ({ ...base, color: "#111827" /* gray-900 */ }),
    menuPortal: (base) => ({ ...base, zIndex: 1400 }), // 모달 위로
    menu: (base) => ({
      ...base,
      borderRadius: 12,
      border: "1px solid #E5E7EB", // gray-200
      overflow: "hidden",
      boxShadow: "0 8px 16px rgba(0,0,0,0.08)",
    }),
    option: (base, state) => ({
      ...base,
      fontSize: 14,
      padding: "10px 12px",
      cursor: "pointer",
      backgroundColor: state.isSelected
        ? "#F3F0FF" // 연보라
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
        setForm(initialForm); // 수동 닫기 시도에도 초기화
        onClose();
      }}
    >
      <div className="flex flex-col gap-4">
        {/* 팀 이름 */}
        <TextField
          label="팀 이름"
          placeholder="팀 이름을 입력하세요"
          maxLength={15}
          value={form.name}
          onChange={(e) => handleChange("name", e.target.value)}
        />

        {/* 카테고리 */}
        <label className="h-1 text-sm font-medium text-[#6B6B6B]">
          카테고리
        </label>
        {/* 셀렉트 */}
        <ReactSelect
          instanceId="team-category" // 접근성/경고 방지용
          options={categoryOptions}
          value={categoryOptions.find((o) => o.value === form.category) ?? null}
          onChange={(opt) => handleChange("category", opt?.value ?? "")}
          placeholder="카테고리를 선택하세요"
          menuPortalTarget={document.body} // 모달 위에 떠야함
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
              accept=".jpg,.jpeg,.png"
              className="hidden"
              onChange={handleFile}
            />
            {form.profileImage && (
              <span className="text-[#444]">{form.profileImage.name}</span>
            )}
          </label>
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
