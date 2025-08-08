import TeamListCard from "../components/TeamListCard";
import axios from "@/apis/axiosInstance";
import { Button } from "../components/Button";
import defaultProfile from "@/assets/icon/logo_purple.svg";
import { useRef, useState, useEffect } from "react";

const MyPage = function () {
  const [userData, setUserData] = useState(null);
  const [userTeam, setUserTeam] = useState(null);
  const [isEditingUser, setIsEditingUser] = useState(false);
  const [form, setForm] = useState({
    nickname: "",
    previewImage: null,
    file: null,
  });
  const [loading, setLoading] = useState(false);
  const [nickStatus, setNickStatus] = useState(null);
  const [error, setError] = useState("");
  const curYear = new Date().getFullYear();
  const [nicknameAvailable, setNicknameAvailable] = useState(true);

  const defaultNickname = useRef("");

  //
  const fileInputRef = useRef(null);
  //
  useEffect(() => {
    const userId = localStorage.getItem("userId");

    if (!userId) {
      alert("로그인이 필요한 서비스 입니다.");
    }

    axios
      .get(`/users/${userId}`)
      .then((res) => {
        setUserData(res.data);
        setForm({
          nickname: res.data.nickname,
          previewImage: res.data.profileImage,
          file: null,
        });
        defaultNickname.current = res.data.nickname;
      })
      .catch((err) => {
        console.error("사용자 정보 에러:", err);
      });

    axios
      .get(`/users/${userId}/teams`)
      .then((res) => {
        setUserTeam(res.data);
      })
      .catch((err) => {
        console.error("팀 정보 에러:", err);
      });
  }, []);

  const isNicknameValid = form.nickname.trim().length >= 2;

  const handleNicknameCheck = async () => {
    if (!isNicknameValid) {
      setError("닉네임을 입력하세요.");
      return;
    }
    setError("");
    setLoading(true);
    setNickStatus(null);

    try {
      const res = await axios.get(
        `/users/check-nickname?nickname=${encodeURIComponent(form.nickname)}`
      );
      if (res.data?.available) {
        setNicknameAvailable(true);
        setNickStatus("ok");
      } else {
        setNicknameAvailable(false);
        setNickStatus("dup");
        setError("이미 사용 중인 닉네임입니다.");
      }
    } catch (e) {
      setNickStatus("error");
      setError("확인 중 오류가 발생했습니다.");
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setForm({
        ...form,
        previewImage: URL.createObjectURL(file),
        file,
      });
    }
  };

  const handleUserUpdate = async () => {
    const userId = localStorage.getItem("userId");
    const formData = new FormData();
    formData.append(
      "user",
      JSON.stringify({ nickname: form.nickname, deleteProfileImage: false })
    );
    if (form.file) {
      formData.append("profileImage", form.file);
    }

    try {
      const res = await axios.patch(`/users/${userId}`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      setUserData(res.data);
      setIsEditingUser(false);
      setNickStatus(null);

      // ✅ nickname을 localStorage에 저장
      if (res.data?.nickname) {
        localStorage.setItem("nickname", res.data.nickname);
      }

      alert("수정 완료!");
    } catch (err) {
      console.error("수정 실패", err);
      alert("수정에 실패했습니다.");
    }
  };


  const handleUserDelete = async () => {
    const userId = localStorage.getItem("userId");
    const formData = new FormData();
    formData.append(
      "user",
      JSON.stringify({
        isDel: true,
      })
    );

    try {
      await axios.patch(`/users/${userId}`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      alert("회원 탈퇴 처리되었습니다.");
      // 예: 로그아웃 처리 및 홈 이동
      localStorage.clear();
      window.location.href = "/";
    } catch (err) {
      console.error("회원 탈퇴 실패", err);
      alert("회원 탈퇴에 실패했습니다.");
    }
  };

  const handleCancelEdit = () => {
    setForm({
      nickname: userData.nickname,
      previewImage: userData.profileImage,
      file: null,
    });
    setError("");
    setNickStatus(null);
    setIsEditingUser(false);
  };

  const canChangeNickname = function (event) {
    setForm({ ...form, nickname: event.target.value });
    if (defaultNickname.current === event.target.value) {
      setNicknameAvailable(true);
    } else {
      setNicknameAvailable(false);
    }
  };

  const btnVariant = nicknameAvailable // 중복 검사 완료 여부
    ? nicknameAvailable
      ? "gray"
      : "lavender"
    : isNicknameValid
      ? "lavender"
      : "gray";

  if (!userData || !userTeam) {
    return <div className="text-center mt-20">로딩 중...</div>;
  }

  return (
    <div className="flex justify-center gap-[80px] mt-[30px]">
      {/* 왼쪽 회원 정보 카드 */}
      <div className="flex justify-center border-2 border-teamColor bg-white rounded-3xl w-[225px] shadow-xl py-4 px-4">
        <div className="flex flex-col items-center w-full">
          {/* 프로필 이미지 */}
          {isEditingUser ? (
            <label
              htmlFor="profile-upload"
              className="cursor-pointer flex flex-col justify-center items-center"
            >
              <img
                src={form.previewImage || defaultProfile}
                alt="프로필"
                className="rounded-full w-[120px] h-[120px] mb-3 object-cover"
              />
              {/*  */}
              <Button
                onClick={() => fileInputRef.current.click()}
                size="xs"
                variant="lavender"
                className="mt-2 w-[70px]"
              >
                이미지 변경
              </Button>
              {/*  */}
              <input
                ref={fileInputRef}
                id="profile-upload"
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
          ) : (
            <img
              src={userData.profileImage || defaultProfile}
              alt="프로필 사진"
              onError={(e) => {
                e.currentTarget.src = defaultProfile;
              }}
              className="rounded-full w-[120px] h-[120px] mb-3"
            />
          )}

          {/* 본문 내용 */}
          <div className="flex flex-col items-center gap-2 w-[90%]">
            {isEditingUser ? (
              <>
                <div className="flex gap-2 items-center w-full mt-2">
                  <input
                    type="text"
                    value={form.nickname}
                    onChange={canChangeNickname}
                    className="border border-gray-300 rounded px-2 py-1 w-full"
                  />
                  <Button
                    size="sm"
                    variant={btnVariant}
                    disabled={loading || !isNicknameValid}
                    className="shrink-0 h-[40px] px-3"
                    onClick={handleNicknameCheck}
                  >
                    {loading ? "확인 중…" : "중복 확인"}
                  </Button>
                </div>

                <div className="min-h-[20px] text-center text-sm">
                  {nickStatus === "ok" && (
                    <p className="text-green-600">사용 가능 ✓</p>
                  )}
                  {error && <p className="text-red-600">{error}</p>}
                </div>
              </>
            ) : (
              <p className="font-bold text-center">{userData.nickname}</p>
            )}

            <div className="mt-0">
              {/* 기본 정보 */}
              <p className="text-center text-sm">{userData.email}</p>
              <p className="text-center text-sm">
                {userData.createdAt.slice(0, 4)} 년 가입
              </p>
              <p className="text-center text-sm">
                {userData.gender === "FEMALE" ? "여성" : "남성"}
              </p>
              <p className="text-center text-sm">
                {curYear - userData.birth.slice(0, 4) + 1}세
              </p>
            </div>

            {/* 버튼 */}
            {isEditingUser ? (
              <>
                <div className="flex gap-2 justify-center mt-1 w-full">
                  <Button
                    variant={nicknameAvailable ? "lavender" : "gray"}
                    onClick={handleUserUpdate}
                  >
                    수정 완료
                  </Button>
                  <Button variant="outline" onClick={handleCancelEdit}>
                    수정 취소
                  </Button>
                </div>
                <Button
                  variant="destructive"
                  onClick={handleUserDelete}
                  className="mt-1 w-full"
                >
                  회원 탈퇴하기
                </Button>
              </>
            ) : (
              <Button
                className="mt-2 w-full"
                variant="lavender"
                onClick={() => setIsEditingUser(true)}
              >
                회원 정보 수정
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* 오른쪽 내 팀 목록 */}
      <div className="border-2 border-teamColor bg-white rounded-3xl w-[850px] h-[800px] flex flex-col items-center shadow-xl min-h-0">
        <div className="flex items-center justify-center border-2 border-teamColor bg-white rounded-full w-[300px] h-[40px] shadow-lg mt-8 mb-4">
          <p className="font-black text-xl">내팀</p>
        </div>
        <div className="w-full flex-1 overflow-y-auto min-h-0 px-4 pb-6">
          <div className="flex flex-col items-center gap-4">
            {userTeam.map((team) => (
              <TeamListCard key={team.teamId} team={team} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default MyPage;
