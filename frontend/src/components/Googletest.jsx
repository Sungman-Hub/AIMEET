// src/components/Google.jsx
import { useEffect, useState } from "react";
import RegisterStepModal from "@/components/RegisterStepModal";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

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
      .then((data) => {
        console.log("백엔드 응답:", data);
        localStorage.setItem("providerId", data.providerId)
        localStorage.setItem("email", data.email)

        if (data.needRegister) {
          // ③ 가입 추가 정보가 필요하므로 모달 오픈
          setOpenRegisterModal(true);
        } else {
          login(data.accessToken, data.user.userId, data.user.nickname);
          onClose?.();
          navigate("/");
        }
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
