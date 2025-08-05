import LandingImage from "@/assets/icon/landingimg.png";
import { Button } from "../../components/Button";
import { useNavigate } from "react-router-dom";
export default function Home() {
  const navigate = useNavigate();

  const goService = function () {
    navigate("/teams");
    console.log("서비스 바로가기");
  };

  return (
    <div className="flex items-center justify-center m-atuo">
      <img
        src={LandingImage}
        alt="Landing Image"
        className="w-[500px] h-[500px] my-24 mr-28"
      />
      <div>
        <h1 className="font-black">
          자유롭게 회의하고 <br /> 편하게 요약받자!
        </h1>
        <p className=" font-bold text-xl">회상회의 AI 자동요약 서비스</p>
        <p className="font-normal text-[#A593E0] text-xl">AIMeet</p>
        <Button
          variant="lavender"
          onClick={goService}
          className="mt-8 w-[210px] h-[50px] text-md"
        >
          서비스 바로가기
        </Button>
      </div>
    </div>
    // <div className="max-w-[1000px] mx-auto px-4">
    //   <Notification />
    //   <MeetingList
    //     meetingDate="250728"
    //     meetingTitle="세계여행 가보자"
    //     meetingManger="신승민"
    //   />
    //   <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-[100px] gap-y-6 justify-items-center">
    //     <TeamBox
    //       teamImage="https://encrypted-tbn2.gstatic.com/images?q=tbn:ANd9GcSFHHW4Akiua_Svk7bnbokp5e97rBorLuO9fEFGvIOUbnMVpAcekewvFev52NETcNrHagNHwJGJu3eKjZYQTpqucRecxRKMY6hs3A6UDMIiIw"
    //       teamName="세계여행"
    //       teamTag="취미"
    //     />
    //     <TeamBox />
    //     <TeamBox />
    //     <TeamBox />
    //   </div>
    //   <div className="flex flex-col justify-center items-center">
    //     <TeamList
    //       teamImage="https://encrypted-tbn2.gstatic.com/images?q=tbn:ANd9GcSFHHW4Akiua_Svk7bnbokp5e97rBorLuO9fEFGvIOUbnMVpAcekewvFev52NETcNrHagNHwJGJu3eKjZYQTpqucRecxRKMY6hs3A6UDMIiIw"
    //       teamLeader="신승민"
    //       teamTag="취미"
    //       teamName="세계여행"
    //       teamDescription="세계여행 갈사람?"
    //       width = "w-[900px]"
    //       height = "h-[150px]"
    //       imageStyle="w-[100px] h-[100px]"
    //     />
    //     <TeamList />
    //     <TeamList />
    //     <TeamList />
    //   </div>
    // </div>
  );
}
