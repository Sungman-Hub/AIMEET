// src/components/TeamEditModal.jsx
import React, { useMemo, useRef, useState, useEffect } from "react";
import { Button } from "@/components/Button";
import TextField from "@/components/TextField";
import TextArea from "@/components/TextArea";
import Select from "@/components/Select";

const CATEGORY_OPTIONS = [
  { value: "SELF-DEV", label: "자기개발" },
  { value: "HOBBY", label: "취미" },
  { value: "BUSINESS", label: "비즈니스" },
  { value: "SOCIAL", label: "사교모임" },
];

const NAME_MIN = 2;
const NAME_MAX = 30;
const DESC_MAX = 500;
const MAX_MEMBERS_MIN = 1;
const MAX_MEMBERS_MAX = 200;
const MAX_IMG_MB = 5;
const IMG_ACCEPT_RE = /^image\/(png|jpe?g|webp|gif)$/i;

export default function TeamEditModal({
  open,
  form,
  onChange,
  onFileChange,
  onSubmit,
  onCancel,
}) {
  const fileInputRef = useRef(null);

  const [fieldErrors, setFieldErrors] = useState({});
  const [commonError, setCommonError] = useState("");

  const openFilePicker = () => fileInputRef.current?.click();

  const onFileChangeGuard = (e) => {
    setCommonError("");
    const file = e.target.files?.[0];
    if (!file) return;

    const okType = IMG_ACCEPT_RE.test(file.type);
    const okSize = file.size <= MAX_IMG_MB * 1024 * 1024;
    if (!okType || !okSize) {
      setCommonError(
        `이미지 형식(png/jpg/webp/gif), ${MAX_IMG_MB}MB 이하만 가능합니다.`
      );
      e.target.value = "";
      return;
    }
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

  // 필드 검증
  const validate = () => {
    const errors = {};

    const name = (form.name ?? "").trim();
    if (name.length < NAME_MIN || name.length > NAME_MAX) {
      errors.name = `팀 이름은 ${NAME_MIN}~${NAME_MAX}자입니다.`;
    }

    const catValues = CATEGORY_OPTIONS.map((o) => o.value);
    if (!catValues.includes(form.category)) {
      errors.category = "카테고리를 선택해주세요.";
    }

    const max = Number(form.maxMembers);
    if (
      !Number.isInteger(max) ||
      max < MAX_MEMBERS_MIN ||
      max > MAX_MEMBERS_MAX
    ) {
      errors.maxMembers = `최대 인원은 ${MAX_MEMBERS_MIN}~${MAX_MEMBERS_MAX} 사이의 정수입니다.`;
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
  }, [form.name, form.category, form.maxMembers, form.description]);

  const hasChanges = useMemo(() => {
    return true;
  }, [form]);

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
        className="relative z-10 w-[640px] max-w-[95vw] rounded-2xl bg-white p-6 shadow-xl max-h-[85vh] overflow-y-auto"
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

        <div className="mt-4 grid grid-cols-3 gap-4">
          {/* 이미지 업로드 */}
          <div className="col-span-1">
            <label className="block text-sm text-gray-600 mb-2">
              프로필 이미지
            </label>

            {/* 클릭 박스(라벨) */}
            <label
              htmlFor="team-image-input"
              className="block w-36 h-36 border rounded-lg overflow-hidden cursor-pointer group"
              title="이미지 업로드"
              aria-label="팀 이미지 업로드"
            >
              {form.previewImage ? (
                <div className="relative w-full h-full">
                  <img
                    src={form.previewImage}
                    alt="팀 이미지 미리보기"
                    className="w-full h-full object-cover"
                  />
                  {/* 삭제 버튼 */}
                  <button
                    type="button"
                    onClick={onDeleteImage}
                    className="absolute top-2 right-2 rounded-full bg-black/60 text-white w-7 h-7 leading-none flex items-center justify-center hover:bg-black/80"
                    title="이미지 삭제"
                    aria-label="이미지 삭제"
                    onMouseDown={(e) => e.preventDefault()} // 라벨 클릭 전파 방지
                  >
                    ×
                  </button>
                </div>
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-sm text-gray-400 group-hover:bg-gray-50">
                  <span className="text-xl mb-1">📷</span>
                  이미지 업로드
                </div>
              )}
            </label>

            {/* 명시적 버튼(가시성/접근성 강화) */}
            <div className="mt-2 flex gap-2">
              <Button variant="outline" size="sm" onClick={openFilePicker}>
                이미지 선택
              </Button>
            </div>

            <input
              id="team-image-input"
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={onFileChangeGuard}
              className="hidden"
            />
          </div>

          {/* 텍스트 필드들 */}
          <div className="col-span-2 space-y-3">
            <div>
              <label className="block text-sm text-gray-600 mb-1">
                팀 이름
              </label>
              <TextField
                value={form.name ?? ""}
                maxLength={15}
                onChange={(e) => onChange("name", e.target.value)}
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
                  fieldErrors.category ? "ring-1 ring-rose-300 rounded-md" : ""
                }`}
                aria-invalid={!!fieldErrors.category}
                aria-describedby={fieldErrors.category ? "cat-err" : undefined}
              />
              {fieldErrors.category && (
                <p id="cat-err" className="text-rose-600 text-xs mt-1">
                  {fieldErrors.category}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm text-gray-600 mb-1">
                최대 인원
              </label>
              <TextField
                inputMode="numeric"
                type="number"
                value={form.maxMembers ?? ""}
                onChange={(e) => onChange("maxMembers", e.target.value)}
                className={`w-full ${
                  fieldErrors.maxMembers ? "border-rose-300" : ""
                }`}
                aria-invalid={!!fieldErrors.maxMembers}
                aria-describedby={
                  fieldErrors.maxMembers ? "max-err" : undefined
                }
                min={MAX_MEMBERS_MIN}
                max={MAX_MEMBERS_MAX}
              />
              {fieldErrors.maxMembers && (
                <p id="max-err" className="text-rose-600 text-xs mt-1">
                  {fieldErrors.maxMembers}
                </p>
              )}

              <label className="block text-sm text-gray-600 mb-1 mt-3">
                마감 여부
              </label>
              <div className="flex gap-4 mt-2">
                <label className="flex items-center gap-1 cursor-pointer">
                  <input
                    type="radio"
                    name="adminLocked"
                    value="false"
                    checked={!form.adminLocked}
                    onChange={() => onChange("adminLocked", false)}
                  />
                  모집 중
                </label>

                <label className="flex items-center gap-1 cursor-pointer">
                  <input
                    type="radio"
                    name="adminLocked"
                    value="true"
                    checked={!!form.adminLocked}
                    onChange={() => onChange("adminLocked", true)}
                  />
                  모집 마감
                </label>
              </div>
            </div>
          </div>

          <div className="col-span-3">
            <label className="block text-sm text-gray-600 mb-1">설명</label>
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
          <Button variant="lavender" onClick={handleSave} disabled={!isValid}>
            저장
          </Button>
        </div>
      </div>
    </div>
  );
}
