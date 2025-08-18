// src/components/TeamEditModal.jsx
import React, { useMemo, useRef, useState, useEffect } from "react";
import { Button } from "@/components/Button";
import TextField from "@/components/TextField";
import TextArea from "@/components/TextArea";
import Select from "@/components/Select";
import { Lock, Unlock } from "lucide-react";

const CATEGORY_OPTIONS = [
  { value: "BUSINESS", label: "비즈니스" },
  { value: "SELF-DEV", label: "자기개발" },
  { value: "HOBBY", label: "취미" },
  { value: "SOCIAL", label: "소셜" },
];

const NAME_MIN = 2;
const NAME_MAX = 15;
const DESC_MAX = 150;
const MAX_MEMBERS_MIN = 2;
const MAX_MEMBERS_MAX = 10;
const MAX_IMG_MB = 5;
const IMG_ACCEPT_RE = /^image\/(png|jpe?g|webp|gif)$/i;

/* ── 이미지 포맷 스니핑(매직 넘버) ── */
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

export default function TeamEditModal({
  open,
  form,
  hasChanges,
  minMembersAllowed,
  onChange,
  onFileChange,
  onSubmit,
  onCancel,
}) {
  const fileInputRef = useRef(null);

  const [fieldErrors, setFieldErrors] = useState({});
  const [commonError, setCommonError] = useState("");

  // 숫자 유틸
  const isDigits = (v) => /^\d+$/.test(v);
  const dynamicMin = Math.max(MAX_MEMBERS_MIN, Number(minMembersAllowed ?? 0));
  const minAttr = Math.min(dynamicMin, MAX_MEMBERS_MAX);

  const handleMaxMembersChange = (e) => {
    const v = e.target.value;
    if (v === "") {
      onChange?.("maxMembers", "");
      return;
    }
    if (!isDigits(v) || v.length > 2) return;
    const n = Number(v);
    if (n > MAX_MEMBERS_MAX) return;
    onChange?.("maxMembers", v);
  };

  const handleMaxMembersBlur = () => {
    const raw = String(form.maxMembers ?? "");
    if (raw === "") {
      onChange?.("maxMembers", dynamicMin);
      return;
    }
    const n = Number(raw);
    if (Number.isNaN(n)) {
      onChange?.("maxMembers", dynamicMin);
      return;
    }
    if (n < dynamicMin) {
      onChange?.("maxMembers", dynamicMin);
      return;
    }
    if (n > MAX_MEMBERS_MAX) {
      onChange?.("maxMembers", MAX_MEMBERS_MAX);
      return;
    }
  };

  const preventWheelChange = (e) => e.currentTarget.blur();

  const openFilePicker = () => fileInputRef.current?.click();

  const onFileChangeGuard = async (e) => {
    setCommonError("");
    const file = e.target.files?.[0];
    if (!file) return;

    // 용량 체크
    const okSize = file.size <= MAX_IMG_MB * 1024 * 1024;
    if (!okSize) {
      alert(`프로필 이미지는 ${MAX_IMG_MB}MB 이하만 가능합니다.`);
      e.target.value = "";
      return;
    }

    // 헤더(매직 넘버)로 실제 이미지 포맷 확인
    const detected = await sniffImageType(file);
    const allowed = ["jpeg", "png", "gif", "webp"];
    if (!detected || !allowed.includes(detected)) {
      alert(
        "PNG/JPG/JPEG/GIF/WEBP 형식의 올바른 이미지 파일만 업로드할 수 있습니다."
      );
      e.target.value = "";
      return;
    }

    // 통과 → 원래 파일 처리 로직 호출
    onFileChange?.(e);
    onChange?.("deleteTeamImage", false);
    e.target.value = "";
  };

  // 이미지 삭제(X)
  const onDeleteImage = () => {
    setCommonError("");
    onChange?.("previewImage", null);
    onChange?.("file", null);
    onChange?.("deleteTeamImage", true);
  };

  // 팀 이름 입력 제한: 특수문자/이모지 불가, 중간 공백 허용, 앞 공백 금지
  const handleNameChange = (e) => {
    let v = e.target.value;
    v = v.replace(/[^a-zA-Z0-9가-힣ㄱ-ㅎㅏ-ㅣ ]/g, ""); // 허용 문자만
    v = v.replace(/^\s+/, ""); // 선행 공백 제거
    onChange?.("name", v);
  };

  // 필드 검증
  const validate = () => {
    const errors = {};
    const MIN = dynamicMin;
    const MAX = MAX_MEMBERS_MAX;

    const name = (form.name ?? "").trim(); // 저장/검증은 trim 기준
    if (name.length < NAME_MIN || name.length > NAME_MAX) {
      errors.name = `팀 이름은 ${NAME_MIN}~${NAME_MAX}자입니다.`;
    }

    const catValues = CATEGORY_OPTIONS.map((o) => o.value);
    if (!catValues.includes(form.category)) {
      errors.category = "카테고리를 선택해주세요.";
    }

    const max = Number(form.maxMembers);
    if (MIN > MAX) {
      errors.maxMembers = `현재 인원(${minMembersAllowed}명)이 ${MAX}명을 초과하여 최대 인원을 줄일 수 없습니다.`;
    } else if (!Number.isInteger(max) || max < MIN || max > MAX) {
      errors.maxMembers = `최대 인원은 ${MIN}~${MAX} 사이의 정수입니다.\n현재 인원(${minMembersAllowed}명)보다 작을 수 없습니다.`;
    }

    const desc = form.description ?? "";
    if (desc.length > DESC_MAX) {
      errors.description = `설명은 ${DESC_MAX}자 이내여야 합니다.`;
    }

    setFieldErrors(errors);
    return errors;
  };

  useEffect(() => {
    validate();
  }, [
    form.name,
    form.category,
    form.maxMembers,
    form.description,
    minMembersAllowed,
  ]);

  const isValid = useMemo(
    () => Object.keys(fieldErrors).length === 0,
    [fieldErrors]
  );

  const handleSave = () => {
    setCommonError("");
    const errors = validate();
    if (Object.keys(errors).length > 0) {
      setCommonError("입력값을 확인해주세요.");
      return;
    }
    if (!hasChanges) {
      setCommonError("변경된 내용이 없습니다.");
      return;
    }
    // 저장 직전 이름 앞뒤 공백 제거 적용
    const trimmedName = (form.name ?? "").trim();
    if (trimmedName !== (form.name ?? "")) {
      onChange?.("name", trimmedName);
    }
    onSubmit?.();
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="team-edit-title"
    >
      {/* dim */}
      <div className="absolute inset-0 bg-black/40" onClick={onCancel} />

      {/* modal */}
      <div
        className="relative z-10 w-[720px] max-w-[95vw] rounded-2xl bg-white p-6 shadow-xl max-h-[85vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 id="team-edit-title" className="text-lg font-bold text-gray-800">
          팀 정보 수정
        </h3>

        {/* 공통 에러 */}
        {commonError ? (
          <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-rose-700 text-sm">
            {commonError}
          </div>
        ) : null}

        <div className="mt-4 grid grid-cols-3 gap-y-4 gap-x-10 md:gap-x-16">
          {/* 이미지 업로드 */}
          <div className="col-span-1">
            <label className="block text-sm text-gray-600 mb-2">
              프로필 이미지
            </label>

            {form.previewImage ? (
              <div className="relative w-56 h-56 sm:h-60 rounded-lg overflow-hidden border border-dashed border-gray-300 ">
                <img
                  src={form.previewImage}
                  alt="팀 이미지 미리보기"
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={onDeleteImage}
                  className="absolute top-2 right-2 rounded-full bg-black/60 text-white w-8 h-8 flex items-center justify-center hover:bg-black/80"
                  aria-label="이미지 삭제"
                  title="이미지 삭제"
                >
                  ×
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={openFilePicker}
                className="w-56 h-56 sm:h-60 rounded-lg border-2 border-dashed border-gray-300 flex flex-col items-center justify-center hover:bg-gray-50"
                aria-label="이미지 업로드"
                title="이미지 업로드"
              >
                <span className="text-2xl mb-1">📷</span>
                <p className="text-gray-700 text-sm font-semibold">
                  대표 이미지 업로드
                </p>
                <p className="text-gray-500 text-[11px] mt-0.5">
                  클릭하여 이미지를 선택하세요
                </p>
                <p className="text-gray-400 text-[10px] mt-0.5">
                  이미지를 첨부하지 않으면 기본이미지로 설정됩니다.
                </p>
                <p className="text-gray-400 mt-1 text-xs">
                  허용 확장자 : "jpg", "jpeg", "png", "webp" / 5MB 이하
                </p>
              </button>
            )}

            <input
              id="team-image-input"
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={onFileChangeGuard}
              className="hidden"
            />
          </div>

          {/* 텍스트 필드들 */}
          <div className="col-span-2 space-y-10">
            <div>
              <label className="block text-sm text-gray-600 mb-1">
                팀 이름
              </label>
              <TextField
                value={form.name ?? ""}
                maxLength={15}
                onChange={handleNameChange}
                placeholder="팀 이름"
                className={`w-full ${
                  fieldErrors.name ? "border-rose-300" : ""
                }`}
                aria-invalid={!!fieldErrors.name}
                aria-describedby={fieldErrors.name ? "name-err" : undefined}
              />
              {fieldErrors.name && (
                <p id="name-err" className="text-rose-600 text-xs mt-1">
                  {fieldErrors.name}
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              {/* 카테고리 */}
              <div>
                <label className="block text-sm text-gray-600 mb-1">
                  카테고리
                </label>
                <Select
                  value={form.category ?? ""}
                  onValueChange={(v) => onChange("category", v)}
                  placeholder="카테고리를 선택하세요"
                  options={CATEGORY_OPTIONS}
                  className={`w-full ${
                    fieldErrors.category
                      ? "ring-1 ring-rose-300 rounded-md"
                      : ""
                  }`}
                  aria-invalid={!!fieldErrors.category}
                  aria-describedby={
                    fieldErrors.category ? "cat-err" : undefined
                  }
                />
                {fieldErrors.category && (
                  <p id="cat-err" className="text-rose-600 text-xs mt-1">
                    {fieldErrors.category}
                  </p>
                )}
              </div>

              {/* 최대 인원 */}
              <div>
                <label className="block text-sm text-gray-600 ">
                  최대 인원
                </label>
                <TextField
                  label={undefined}
                  inputMode="numeric"
                  type="number"
                  value={String(form.maxMembers ?? "")}
                  onChange={handleMaxMembersChange}
                  onBlur={handleMaxMembersBlur}
                  onWheel={preventWheelChange}
                  className={`w-full ${
                    fieldErrors.maxMembers ? "border-rose-300" : ""
                  }`}
                  aria-invalid={!!fieldErrors.maxMembers}
                  aria-describedby={
                    fieldErrors.maxMembers ? "max-err" : undefined
                  }
                  min={minAttr}
                  max={MAX_MEMBERS_MAX}
                />
                {fieldErrors.maxMembers && (
                  <p
                    id="max-err"
                    className="text-rose-600 text-xs mt-1 whitespace-pre-line"
                  >
                    {fieldErrors.maxMembers}
                  </p>
                )}
              </div>
            </div>

            {/* 잠김 여부 */}
            <div className="mt-3">
              <div className="flex items-center">
                <div className="flex items-center gap-1">
                  <span className="text-sm text-gray-600">잠김 여부</span>
                  <div className="relative group">
                    <button
                      type="button"
                      aria-label="잠김 여부 설명"
                      className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-gray-300 text-gray-500 hover:bg-gray-50"
                    >
                      <span className="text-[10px] font-bold">i</span>
                    </button>
                    <div
                      role="tooltip"
                      className="absolute left-1/2 -translate-x-1/2 top-6 z-20 w-max max-w-xs rounded-md border border-gray-200 bg-white px-3 py-2 text-xs text-gray-700 shadow-md opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"
                    >
                      정원이 가득 차면 자동으로 잠기며, 이 토글은 팀장의 수동
                      잠금입니다.
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 ml-6">
                  <Unlock
                    className={`h-4 w-4 ${
                      !form.adminLocked ? "text-[#8B74C9]" : "text-gray-400"
                    }`}
                    aria-hidden="true"
                  />

                  <button
                    type="button"
                    role="switch"
                    aria-checked={!!form.adminLocked}
                    aria-label="수동 잠금 전환"
                    onClick={() => onChange("adminLocked", !form.adminLocked)}
                    className={`relative h-7 w-14 rounded-full transition-colors duration-300 shadow-inner
                      ${
                        form.adminLocked
                          ? "bg-gradient-to-r from-[#A594E0] to-[#8B74C9]"
                          : "bg-gray-300"
                      }`}
                  >
                    <span
                      className={`absolute top-0.5 left-0.5 h-6 w-6 rounded-full bg-white shadow-md transition-transform duration-300
                        ${
                          form.adminLocked ? "translate-x-7" : "translate-x-0"
                        }`}
                    />
                  </button>

                  <Lock
                    className={`h-4 w-4 ${
                      form.adminLocked ? "text-[#8B74C9]" : "text-gray-400"
                    }`}
                    aria-hidden="true"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="col-span-3">
            <label className="block text-sm text-gray-600 mb-1">팀 설명</label>
            <TextArea
              rows={4}
              value={form.description ?? ""}
              onChange={(e) => onChange("description", e.target.value)}
              className={`w-full resize-none ${
                fieldErrors.description ? "border-rose-300" : ""
              }`}
              aria-invalid={!!fieldErrors.description}
              aria-describedby={
                fieldErrors.description ? "desc-err" : undefined
              }
              maxLength={DESC_MAX}
            />
            <div className="flex justify-between text-xs text-gray-400 mt-1">
              <span id="desc-err" className="text-rose-600">
                {fieldErrors.description || ""}
              </span>
              <span>
                {form.description?.length ?? 0}/{DESC_MAX}
              </span>
            </div>
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-2">
          <Button variant="outline" onClick={onCancel}>
            취소
          </Button>
          <Button
            variant="lavender"
            onClick={handleSave}
            disabled={!isValid || !hasChanges}
          >
            저장
          </Button>
        </div>
      </div>
    </div>
  );
}
