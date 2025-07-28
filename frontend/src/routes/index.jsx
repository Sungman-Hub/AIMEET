import { Routes, Route } from 'react-router-dom';
import Header from '../components/Header';
import Home from '../pages/home/Home.jsx';
import ComponentTest from '../pages/CompnentTest.jsx';

const AppRoutes = () => {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <div className="flex-1 bg-[#F8FAFF]">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/test" element={<ComponentTest />} />
        </Routes>
      </div>
    </div>
  );
};

export default AppRoutes;
