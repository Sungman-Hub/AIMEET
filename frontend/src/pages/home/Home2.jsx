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
  );
}
