import { Routes, Route } from "react-router-dom";
import Header from "../components/Header";
import Home from "../pages/home/Home.jsx";
import ComponentTest from "../pages/CompnentTest.jsx";
import Test2 from "@/pages/Test2";

const AppRoutes = () => {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <div className="flex-1 bg-[#F8FAFF]">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/test" element={<ComponentTest />} />
          <Route path="/test2" element={<Test2 />} />
        </Routes>
      </div>
    </div>
  );
};

export default AppRoutes;
