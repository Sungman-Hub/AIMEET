// src/components/Google.jsx
import { useEffect, useState } from "react";
import RegisterStepModal from "@/components/RegisterStepModal";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import axios from "axios";

const Google = ({ onClose }) => {
  /* ① 모달 열림 여부를 관리할 state */
  const [openRegisterModal, setOpenRegisterModal] = useState(false);
  const navigate = useNavigate();
  const { login } = useAuth();

  const handleRegisterModalClose = () => {
    setOpenRegisterModal(false);
    onClose?.();
  };

  useEffect(() => {
    const initializeGoogleSignIn = () => {
      if (!window.google) return;

      window.google.accounts.id.initialize({
        client_id:
          "801502737323-rqhio3oe13q7qdcgbdqtatc59b10chp1.apps.googleusercontent.com",
        callback: handleCredentialResponse,
      });

      const el = document.getElementById("google-login-button");
      if (el) {
        // 컨테이너 실제 너비를 사용해 반응형 유지
        const width = el.offsetWidth || 480;

        window.google.accounts.id.renderButton(el, {
          type: "standard",
          theme: "outline",
          size: "large",
          shape: "pill",
          text: "signin_with",
          logo_alignment: "center",
          width,
        });
      }
    };

    initializeGoogleSignIn();
  }, []); // 초기 한 번만 실행

  /* ② GSI 콜백 */
  const handleCredentialResponse = (response) => {
    const idToken = response.credential;
    console.log("받은 id_token:", idToken);

    fetch("https://i13a503.p.ssafy.io:3001/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken }),
      credentials: "include",
    })
      .then((res) => res.json())
      .then(async (data) => {
        console.log("백엔드 응답:", data);

        localStorage.setItem("providerId", data.providerId);
        localStorage.setItem("email", data.email);

        // 👇 1. 가입 추가 정보가 필요한 경우
        if (data.needRegister) {
          setOpenRegisterModal(true);
          return;
        }

        // 👇 2. 탈퇴한 유저인 경우 복구 여부 확인
        console.log(data.user);
        if (data.user.del) {
          const confirmRestore = window.confirm(
            "탈퇴한 계정이 존재합니다.\n복구하시겠습니까?"
          );
          if (!confirmRestore) {
            alert("로그인이 취소되었습니다.");
            return;
          }

          // 👇 3. 복구 API 호출
          try {
            const formData = new FormData();
            formData.append(
              "user",
              JSON.stringify({
                isDel: false,
              })
            );

            await axios.patch(
              `https://i13a503.p.ssafy.io:3001/users/${data.user.userId}`,
              formData,
              {
                headers: {
                  "Content-Type": "multipart/form-data",
                  Authorization: `Bearer ${data.accessToken}`,
                },
              }
            );

            alert("계정이 복구되었습니다.");
          } catch (err) {
            console.error("복구 요청 실패:", err);
            alert("계정 복구에 실패했습니다.");
            return;
          }
        }

        // 👇 4. 정상 로그인 처리
        login(data.accessToken, data.user.userId, data.user.nickname);
        onClose?.();
        navigate("/");
      })
      .catch((err) => console.error("로그인 통신 오류:", err));
  };

  /* ⑤ JSX */
  return (
    <div>
      <div id="google-login-button" className="w-full" />

      {/* needRegister === true 인 경우 모달 표시 */}
      {openRegisterModal && (
        <RegisterStepModal
          isOpen={openRegisterModal}
          onClose={handleRegisterModalClose}
        />
      )}
    </div>
  );
};

export default Google;
