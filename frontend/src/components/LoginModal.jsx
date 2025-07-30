import Logo from "@/assets/icon/logo_purple.svg";
// Modal을 사용하기위해 Modal component import
import Modal from "./Modal";
import GoogleLoginButton from "./GoogleLoginButton";
import Google from "./Googletest";

const LoginModal = function ({ isOpen, loginModalClose }) {
  // isOpen === false(Modal이 뜰 필요가 없는 경우)라면 null 반환
  if (!isOpen) return null;

  // isOpen === true라면 Modal 띄우기
  return (
    <Modal title="" onClose={loginModalClose} claaName="flex items-center">
      <div className="flex flex-col justify-center items-center">
        <img src={Logo} alt="로고" className="w-[200px] h-[130px]" />
        <p className="font-black text-xl mb-5 ">로그인</p>
        <Google onClose={loginModalClose} />
      </div>
    </Modal>
  );
};

export default LoginModal;
