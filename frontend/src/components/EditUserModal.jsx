// components/EditUserModal.jsx
import { createPortal } from "react-dom";
import { useEffect, useRef, useState } from "react";
import { Button } from "./Button";
import defaultProfile from "@/assets/icon/logo_purple.svg";
import axios from "@/apis/axiosInstance";
import ConfirmModal from "@/components/ConfirmModal";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";

const EditUserModal = ({ count, userData, onClose, onUpdate }) => {
  const MAX_NICK = 10;
  // ───────────────── 상태 ─────────────────
  const defaultNicknameRef = useRef(userData.nickname || "");
  const [form, setForm] = useState({
    nickname: userData.nickname || "",
    // 초기 미리보기: 기존 이미지 URL (없으면 null)
    previewImage: userData.profileImage || null,
    // 새로 업로드한 파일 객체
    file: null,
    // 삭제 의도 플래그
    deleteProfileImage: false,
  });

  const [nickStatus, setNickStatus] = useState(null); // 'ok' | 'dup' | null
  const [lastCheckedNick, setLastCheckedNick] = useState(null); // 마지막 OK 닉네임
  const [loading, setLoading] = useState(false); // 닉네임 중복확인 로딩
  const [saving, setSaving] = useState(false); // 저장 로딩
  const [errorMsg, setErrorMsg] = useState(""); // 즉시 에러 문구(닉네임 등)

  const fileInputRef = useRef(null);
  const objectUrlRef = useRef(null); // URL.createObjectURL 정리용

  // ───────────────── 파생 값 ─────────────────
  const trimmedNick = form.nickname.trim();
  const nicknameValid =
    trimmedNick.length >= 2 && trimmedNick.length <= MAX_NICK;
  const nicknameChanged =
    form.nickname.trim() !== defaultNicknameRef.current.trim();
  const imageChanged = !!form.file || form.deleteProfileImage; // 새 파일 업로드 or 삭제 클릭

  // “수정 완료” 활성 조건
  const canSubmit =
    (nicknameChanged || imageChanged) &&
    (!nicknameChanged ||
      (nickStatus === "ok" &&
        nicknameValid &&
        form.nickname.trim() === (lastCheckedNick ?? "")));

  //유저 ID
  const userId = localStorage.getItem("userId");

  // confirm modal을 위한 변수 선언
  const [openConfirm, setOpenConfirm] = useState(false);
  const [check, setCheck] = useState(false);
  const message = useRef("");
  const navigate = useNavigate();
  const { logout } = useAuth();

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

  // 이미지 삭제(X) 클릭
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

  // 닉네임 중복확인 (요구사항 #5: 변경된 경우에만 버튼 노출)
  const handleNicknameCheck = async () => {
    if (!nicknameValid) {
      setErrorMsg(`닉네임은 2~${MAX_NICK}글자 이내로 작성해주세요.`);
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
        setLastCheckedNick(form.nickname.trim());
      } else {
        setNickStatus("dup");
        // setErrorMsg("이미 사용 중인 닉네임입니다.");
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
      onUpdate(res.data); // 부모 갱신
      onClose(); // 닫기
    } catch (err) {
      const msg = err?.response?.data?.message ?? "수정에 실패했습니다.";
      setErrorMsg(msg);
    } finally {
      setSaving(false);
    }
  };

  const deleteAccount = function () {
    if (count == 0) {
      console.log(count);
      setCheck(true);
      message.current = "회원 탈퇴하시겠습니까?";
      setOpenConfirm(true);
    } else {
      setCheck(false);
      message.current =
        "팀 관리자는 회원 탈퇴하실 수 없습니다.\n관리자 권한을 다른 사람에게 위임한 후 시도해주세요.";
      setOpenConfirm(true);
    }
  };

  const handleConfirm = function () {
    if (count == 0) {
      const fd = new FormData();
      fd.append(
        "user",
        JSON.stringify({
          isDel: true,
        })
      );
      axios({
        method: "PATCH",
        url: `/users/${userId}`,
        data: fd,
      })
        .then(() => {
          logout();
          navigate("/teams");
        })
        .catch((err) => console.log("에러 발생", err));
    }
  };

  // 컴포넌트 언마운트 시 미리보기 URL 해제
  useEffect(
    () => () => {
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    },
    []
  );

  // 파일 용량 제한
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

  // 허용: 영문/숫자/한글(완성형+자모), 공백 완전 불가
  const handleNicknameChange = (e) => {
    const value = e.target.value.replace(/[^a-zA-Z0-9가-힣ㄱ-ㅎㅏ-ㅣ]/g, "");
    setForm((prev) => ({ ...prev, nickname: value }));
    setNickStatus(null); // 중복결과 무효화
    setLastCheckedNick(null); // 최근 OK 닉네임도 무효화
    setErrorMsg(""); // 에러 문구 리셋(선택)
  };

  const handleProfileImageChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // 1) 용량 체크
    if (file.size > MAX_IMG_MB * 1024 * 1024) {
      alert(`프로필 이미지는 ${MAX_IMG_MB}MB 이하만 가능합니다.`);
      e.target.value = "";
      return;
    }

    // 2) 헤더(매직넘버) 검사
    const detected = await sniffImageType(file);
    const allowed = ["jpeg", "png", "jpg", "webp"];
    if (!detected || !allowed.includes(detected)) {
      alert(
        "PNG/JPG/JPEG/GIF/WEBP 형식의 올바른 이미지 파일만 업로드할 수 있습니다."
      );
      e.target.value = "";
      return;
    }

    // 3) (선택) 실제 디코딩 가능 여부 확인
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

    // 기존 objectURL 정리 후 새 URL 생성
    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    const url = URL.createObjectURL(file);
    objectUrlRef.current = url;

    // 기존 상태 키에 맞춰서 저장 (예: profileImageFile/previewImage 등)
    setForm((prev) => ({
      ...prev,
      file,
      previewImage: url,
      deleteProfileImage: false,
    }));
    e.target.value = ""; // 같은 파일 재선택 가능
  };

  // ───────────────── UI ─────────────────
  return createPortal(
    <div
      className="fixed inset-0 z-50 bg-black/30 flex justify-center items-center"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white p-6 rounded-xl shadow-lg w-[400px] relative">
        {/* 닫기 */}
        <button
          className="absolute top-3 right-3 text-gray-500 bg-white hover:text-gray-700"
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
                <p className="text-gray-700 font-semibold">
                  대표 이미지 업로드
                </p>
                <p className="text-gray-500 text-sm mt-1">
                  클릭하여 이미지를 선택하세요
                </p>
                <p className="text-gray-400 text-xs mt-2">
                  이미지를 첨부하지 않으면 기본이미지로 설정됩니다.
                </p>
                <p className="text-gray-400 mt-1 text-xs">
                  허용 확장자 : "jpg", "jpeg", "png", "webp" / 5MB 이하
                </p>
              </button>
            )}

            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              className="hidden"
              onChange={handleProfileImageChange}
              ref={fileInputRef}
            />
          </div>

          {/* 닉네임 (라벨 + 변경시에만 중복확인 버튼 + 2글자 미만 경고) */}
          <div className="w-full">
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              닉네임
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                maxLength={MAX_NICK}
                className={`border rounded px-3 py-2 flex-1 ${
                  !nicknameValid ? "border-red-400" : "border-gray-300"
                }`}
                value={form.nickname}
                onChange={handleNicknameChange}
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
            {!nicknameValid && (
              <p className="text-red-500 text-sm mt-1">
                닉네임은 2~{MAX_NICK}글자 이내로 작성해주세요.
              </p>
            )}
            {/* 중복확인 결과 메시지 */}
            {nickStatus === "ok" &&
              nicknameChanged &&
              nicknameValid &&
              form.nickname.trim() === (lastCheckedNick ?? "") && (
                <p className="text-green-600 text-sm mt-1">사용 가능 ✓</p>
              )}
            {nickStatus === "dup" && (
              <p className="text-red-500 text-sm mt-1">
                이미 사용 중인 닉네임입니다.
              </p>
            )}
          </div>

          {/* 에러 공통 메시지 */}
          {errorMsg && <div className="text-red-600 text-sm">{errorMsg}</div>}

          {/* 액션 */}
          <div className="flex gap-2 w-full mt-2">
            <Button
              variant="lavender"
              className="flex-1"
              onClick={handleUserUpdate}
              disabled={!canSubmit || saving}
            >
              {saving ? "저장 중..." : "저장"}
            </Button>
            <Button variant="outline" className="flex-1" onClick={onClose}>
              취소
            </Button>
          </div>
          <p
            className="text-gray-500 text-sm underline ml-auto cursor-pointer"
            onClick={deleteAccount}
          >
            회원 탈퇴
          </p>
        </div>
      </div>
      {openConfirm && (
        <ConfirmModal
          check={check}
          message={message.current}
          handleConfirm={handleConfirm}
          setOpenConfirm={setOpenConfirm}
        />
      )}
    </div>,
    document.body
  );
};

export default EditUserModal;
