// src/components/TeamEditModal.jsx
import React from "react";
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

export default function TeamEditModal({
  open,
  form, // { name, category, description, maxMembers, previewImage, ... }
  onChange, // (field, value) => void
  onFileChange, // (e) => void
  onSubmit, // () => void
  onCancel, // () => void
}) {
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
        className="relative z-10 w-[620px] max-w-[95vw] rounded-2xl bg-white p-6 shadow-xl max-h-[85vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 id="team-edit-title" className="text-lg font-bold text-gray-800">
          팀 정보 수정
        </h3>

        <div className="mt-4 grid grid-cols-3 gap-4">
          {/* 이미지 업로드 */}
          <div className="col-span-1">
            <label className="block text-sm text-gray-600 mb-2">
              프로필 이미지
            </label>
            <label
              htmlFor="team-image-input"
              className="block w-32 h-32 border rounded-lg overflow-hidden cursor-pointer"
              title="이미지 업로드"
            >
              {form.previewImage ? (
                <img
                  src={form.previewImage}
                  alt="preview"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-sm text-gray-400">
                  이미지 업로드
                </div>
              )}
            </label>
            <input
              id="team-image-input"
              type="file"
              accept="image/*"
              onChange={onFileChange}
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
                value={form.name}
                onChange={(e) => onChange("name", e.target.value)}
                placeholder="팀 이름"
                className="w-full"
              />
            </div>

            <div>
              <label className="block text-sm text-gray-600 mb-1">
                카테고리
              </label>
              <Select
                value={form.category}
                onValueChange={(v) => onChange("category", v)}
                placeholder="카테고리를 선택하세요"
                options={CATEGORY_OPTIONS}
                className="w-full"
              />
            </div>

            <div>
              <label className="block text-sm text-gray-600 mb-1">
                최대 인원
              </label>
              <TextField
                type="number"
                value={form.maxMembers}
                onChange={(e) => onChange("maxMembers", e.target.value)}
                className="w-full"
              />
            </div>
            <div>
              <p className="block text-sm text-gray-600 mb-1">마감 여부</p>
              <p className="mt-2 text-sm">모집 중 or 모집 마감</p>
            </div>
          </div>

          <div className="col-span-3">
            <label className="block text-sm text-gray-600 mb-1">설명</label>
            <TextArea
              rows={4}
              value={form.description}
              onChange={(e) => onChange("description", e.target.value)}
              className="w-full resize-none"
            />
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-2">
          <Button variant="outline" onClick={onCancel}>
            취소
          </Button>
          <Button variant="lavender" onClick={onSubmit}>
            저장
          </Button>
        </div>
      </div>
    </div>
  );
}
