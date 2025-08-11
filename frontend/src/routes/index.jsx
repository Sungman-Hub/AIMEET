import { Routes, Route } from "react-router-dom";
import Header from "../components/Header";
import Home from "../pages/home/Home.jsx";
import Home2 from "../pages/home/Home2.jsx";
import ComponentTest from "../pages/CompnentTest.jsx";
import Test2 from "@/pages/Test2";
import TeamDetail from "@/pages/TeamDetail";
import TeamList from "@/pages/TeamList.jsx";
import TeamMain from "../pages/TeamMain.jsx";
import TeamManager from "../pages/TeamManager.jsx";
import TeamMeeting from "../pages/meetingroomtest.jsx";
import JoinForm from "../rtc/JoinForm.jsx";
import MeetingRoomWrapper from "../rtc/MeetingRoomWrapper.jsx";
import MyPage2 from "../pages/MyPage2.jsx";
import TeamMain2 from "../pages/TeamMain2.jsx";
//
import SSMTeamSchedule from "@/pages/SSMTeamSchedule";
//

const token = localStorage.getItem("accessToken");
import SummaryPage from "../pages/summaryPage.jsx";
const AppRoutes = () => {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      {/* [#F8FAFF] */}
      <div className="flex-1 bg-[#FFFFFF]">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/1" element={<Home2 />} />
          <Route path="/test" element={<ComponentTest />} />
          <Route path="/test2" element={<Test2 />} />
          <Route path="/teams/:teamId/detail" element={<TeamDetail />} />
          <Route path="/teams" element={<TeamList />} />
          <Route path="/mypage" element={<MyPage2 />} />
          {/* <Route path="/teams/:teamId" element={<TeamMain />} /> */}
          <Route path="/teams/:teamId" element={<TeamMain2 />} />
          <Route path="/teams/:teamId/manager" element={<TeamManager />} />
          <Route
            path="/teams/:teamId/meetings/:meetingId"
            element={<TeamMeeting />}
          />
          <Route path="/meeting/join" element={<JoinForm token={token} />} />
          <Route path="/meeting/room" element={<MeetingRoomWrapper />} />
          <Route
            path="/teams/:teamId/meetingMinutes/:meetingId"
            element={<SummaryPage />}
          />
          <Route path="/team_test/:teamId" element={<SSMTeamSchedule />} />
        </Routes>
      </div>
    </div>
  );
};

export default AppRoutes;
