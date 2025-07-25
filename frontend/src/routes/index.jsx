import { Routes, Route } from 'react-router-dom';
import Header from '../components/Header';
import Home from '../pages/Home/Home';

const AppRoutes = () => {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <div className="flex-1 bg-[#F8FAFF]">
        <Routes>
          <Route path="/" element={<Home />} />
        </Routes>
      </div>
    </div>
  );
};

export default AppRoutes;
