// src/utils/loginModalBus.js
export const openLoginModal = () => {
  window.dispatchEvent(new CustomEvent("open-login-modal"));
};

export const subscribeLoginModal = (handler) => {
  window.addEventListener("open-login-modal", handler);
  return () => window.removeEventListener("open-login-modal", handler);
};