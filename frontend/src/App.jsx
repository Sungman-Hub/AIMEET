import AppRoutes from "./routes/index.jsx";
import { AuthProvider, useAuth } from "./contexts/AuthContext.jsx";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { useEffect } from "react";

function AuthBootstrap() {
  const { setIsLoggedIn } = useAuth();
  useEffect(() => {
    setIsLoggedIn(!!localStorage.getItem("accessToken"));
  }, []);
  return null;
}

function App() {
  return (
    <AuthProvider>
      <AuthBootstrap />
      {/* 전역 라우트 / 페이지 */}
      <AppRoutes />

      {/* ✅ 전역 Toast 자리 ― 한 번만 두면 끝 */}
      <ToastContainer
        position="top-right"
        autoClose={3000}
        hideProgressBar={false}
        newestOnTop
        pauseOnFocusLoss
        draggable
        pauseOnHover
      />
    </AuthProvider>
  );
}

export default App;
