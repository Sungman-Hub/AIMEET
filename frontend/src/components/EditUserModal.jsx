// components/EditUserModal.jsx
import { createPortal } from "react-dom";
import { useEffect, useRef, useState } from "react";
import { Button } from "./Button";
import defaultProfile from "@/assets/icon/logo_purple.svg";
import axios from "@/apis/axiosInstance";

const EditUserModal = ({ userData, onClose, onUpdate }) => {
  // ───────────────── 상태 ─────────────────
  const defaultNicknameRef = useRef(userData.nickname || "");
  const [form, setForm] = useState({
    nickname: userData.nickname || "",
    // 초기 미리보기: 기존 이미지 URL (없으면 null)
    previewImage: userData.profileImage || null,
    // 새로 업로드한 파일 객체
    file: null,
    // 삭제 의도 플래그 (요구사항 #2)
    deleteProfileImage: false,
  });

  const [nickStatus, setNickStatus] = useState(null); // 'ok' | 'dup' | null
  const [loading, setLoading] = useState(false);       // 닉네임 중복확인 로딩
  const [saving, setSaving] = useState(false);         // 저장 로딩
  const [errorMsg, setErrorMsg] = useState("");        // 즉시 에러 문구(닉네임 등)

  const fileInputRef = useRef(null);
  const objectUrlRef = useRef(null);                   // URL.createObjectURL 정리용

  // ───────────────── 파생 값 ─────────────────
  const nicknameValid = form.nickname.trim().length >= 2;
  const nicknameChanged = form.nickname.trim() !== defaultNicknameRef.current.trim();
  const imageChanged =
    !!form.file || form.deleteProfileImage; // 새 파일 업로드 or 삭제 클릭

  // “수정 완료” 활성 조건 (요구사항 #6)
  // - 닉네임/이미지 둘 중 하나라도 변경이 있어야 함
  // - 닉네임을 변경한 경우: 중복확인 OK && 닉네임 2글자 이상
  // - 닉네임을 변경하지 않은 경우: 이미지 변경만으로 활성화 가능
  const canSubmit =
    (nicknameChanged || imageChanged) &&
    (!nicknameChanged || (nickStatus === "ok" && nicknameValid));

  // ───────────────── 핸들러 ─────────────────
  const openFilePicker = () => fileInputRef.current?.click();

  const onFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // 간단 검증
    const okType = /^image\/(png|jpe?g|webp|gif)$/i.test(file.type);
    const okSize = file.size <= 5 * 1024 * 1024; // 5MB
    if (!okType || !okSize) {
      setErrorMsg("이미지 형식(png/jpg/webp/gif), 5MB 이하만 가능합니다.");
      e.target.value = "";
      return;
    }

    // 기존 objectURL 정리
    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);

    const url = URL.createObjectURL(file);
    objectUrlRef.current = url;

    // 파일 업로드를 선택하면 삭제 플래그는 자동 해제
    setForm((p) => ({
      ...p,
      previewImage: url,
      file,
      deleteProfileImage: false,
    }));
    setErrorMsg("");
    e.target.value = ""; // 같은 파일 재선택 가능
  };

  // 이미지 삭제(X) 클릭 (요구사항 #1, #2)
  const onDeleteImage = () => {
    // 미리보기 및 파일 제거 + 삭제 의도 true
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    setForm((p) => ({
      ...p,
      previewImage: null,
      file: null,
      deleteProfileImage: true,
    }));
    setErrorMsg("");
  };

  // 닉네임 입력
  const onChangeNickname = (e) => {
    const value = e.target.value;
    setForm((p) => ({ ...p, nickname: value }));
    setNickStatus(null);   // 변경 시 중복결과 리셋
    setErrorMsg("");       // 에러 리셋
  };

  // 닉네임 중복확인 (요구사항 #5: 변경된 경우에만 버튼 노출)
  const handleNicknameCheck = async () => {
    if (!nicknameValid) {
      setErrorMsg("닉네임은 2글자 이상 작성해주세요.");
      return;
    }
    setLoading(true);
    setErrorMsg("");
    try {
      const { data } = await axios.get("/users/check-nickname", {
        params: { nickname: form.nickname.trim() },
      });
      if (data.available) {
        setNickStatus("ok");
      } else {
        setNickStatus("dup");
        setErrorMsg("이미 사용 중인 닉네임입니다.");
      }
    } catch {
      setNickStatus(null);
      setErrorMsg("중복 확인 중 오류가 발생했습니다.");
    } finally {
      setLoading(false);
    }
  };

  // 저장 (요구사항 #2: deleteProfileImage 플래그 구분 전송)
  const handleUserUpdate = async () => {
    if (!canSubmit || saving) return;
    setSaving(true);
    try {
      const userId = userData.userId; // 권장: 상위/컨텍스트에서 전달
      const fd = new FormData();
      fd.append(
        "user",
        JSON.stringify({
          nickname: form.nickname.trim(),
          deleteProfileImage: !!form.deleteProfileImage, // true/false 명확히
        })
      );
      if (form.file && !form.deleteProfileImage) {
        fd.append("profileImage", form.file);
      }

      const res = await axios.patch(`/users/${userId}`, fd);
      onUpdate(res.data);  // 부모 갱신
      onClose();           // 닫기
    } catch (err) {
      const msg = err?.response?.data?.message ?? "수정에 실패했습니다.";
      setErrorMsg(msg);
    } finally {
      setSaving(false);
    }
  };

  // 컴포넌트 언마운트 시 미리보기 URL 해제
  useEffect(
    () => () => {
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    },
    []
  );

  // ───────────────── UI ─────────────────
  return createPortal(
    <div
      className="fixed inset-0 z-50 bg-black/30 flex justify-center items-center"
      role="dialog"
      aria-modal="true"
      onClick={(e) => e.currentTarget === e.target && onClose()}
    >
      <div className="bg-white p-6 rounded-xl shadow-lg w-[400px] relative">
        {/* 닫기 */}
        <button
          className="absolute top-3 right-3 text-gray-500 hover:text-gray-700"
          onClick={onClose}
          aria-label="모달 닫기"
        >
          ✕
        </button>

        {/* 제목 (요구사항 #3) */}
        <h2 className="text-xl font-bold mb-4 text-gray-800">회원정보 수정</h2>

        <div className="flex flex-col gap-5">
          {/* 이미지 영역 (사각형 + X버튼, 요구사항 #1,4) */}
          <div className="w-full">
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              대표 이미지
            </label>

            {form.previewImage ? (
              <div className="relative w-80 h-80 rounded-xl overflow-hidden border border-dashed border-gray-300 mx-auto">
                <img
                  src={form.previewImage}
                  alt="프로필 미리보기"
                  className="w-full h-full object-cover"
                />
                {/* 오른쪽 위 X 버튼 */}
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
              // 업로드 플레이스홀더 (요구사항 #1 문구 포함)
              <button
                type="button"
                onClick={openFilePicker}
                className="w-80 h-80 rounded-xl border-2 border-dashed border-gray-300 flex flex-col items-center justify-center hover:bg-gray-50 mx-auto"
              >
                <span className="text-2xl mb-2">📷</span>
                <p className="text-gray-700 font-semibold">대표 이미지 업로드</p>
                <p className="text-gray-500 text-sm mt-1">클릭하여 이미지를 선택하세요</p>
                <p className="text-gray-400 text-xs mt-2">
                  이미지를 첨부하지 않으면 기본이미지로 설정됩니다.
                </p>
              </button>
            )}

            <input
              type="file"
              accept="image/*"
              className="hidden"
              ref={fileInputRef}
              onChange={onFileChange}
            />
          </div>

          {/* 닉네임 (요구사항 #5: 라벨 + 변경시에만 중복확인 버튼 + 2글자 미만 경고) */}
          <div className="w-full">
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              닉네임
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                className={`border rounded px-3 py-2 flex-1 ${
                  !nicknameValid ? "border-red-400" : "border-gray-300"
                }`}
                value={form.nickname}
                onChange={onChangeNickname}
                placeholder="닉네임을 입력하세요"
              />
              {/* 닉네임 변경된 경우에만 노출 */}
              {nicknameChanged && (
                <Button
                  size="sm"
                  variant="lavender"
                  onClick={handleNicknameCheck}
                  disabled={!nicknameValid || loading}
                >
                  {loading ? "확인 중…" : "중복 확인"}
                </Button>
              )}
            </div>
            {/* 2글자 미만 경고 */}
            {!nicknameValid && (
              <p className="text-red-500 text-sm mt-1">
                닉네임은 2글자 이상 작성해주세요.
              </p>
            )}
            {/* 중복확인 결과 메시지 */}
            {nickStatus === "ok" && nicknameChanged && nicknameValid && (
              <p className="text-green-600 text-sm mt-1">사용 가능 ✓</p>
            )}
            {nickStatus === "dup" && (
              <p className="text-red-500 text-sm mt-1">이미 사용 중인 닉네임입니다.</p>
            )}
          </div>

          {/* 에러 공통 메시지 */}
          {errorMsg && (
            <div className="text-red-600 text-sm">{errorMsg}</div>
          )}

          {/* 액션 */}
          <div className="flex gap-2 w-full mt-2">
            <Button
              variant="lavender"
              className="flex-1"
              onClick={handleUserUpdate}
              disabled={!canSubmit || saving}
            >
              {saving ? "저장 중..." : "수정 완료"}
            </Button>
            <Button variant="outline" className="flex-1" onClick={onClose}>
              취소
            </Button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default EditUserModal;
