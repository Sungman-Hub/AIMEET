import { Button } from "../../components/Button";
import MeetingTools from "@/components/MeetingTools";
import TeamBox from "../../components/TeamBox";
import TeamList from "../../components/TeamList";

export default function Home() {
  return (
    <div className="max-w-[1000px] mx-auto px-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-[100px] gap-y-6 justify-items-center">
        <TeamBox
          teamImage="https://encrypted-tbn2.gstatic.com/images?q=tbn:ANd9GcSFHHW4Akiua_Svk7bnbokp5e97rBorLuO9fEFGvIOUbnMVpAcekewvFev52NETcNrHagNHwJGJu3eKjZYQTpqucRecxRKMY6hs3A6UDMIiIw"
          teamName="세계여행"
          teamTag="취미"
        />
        <TeamBox />
        <TeamBox />
        <TeamBox />
      </div>
      <div className="flex flex-col justify-center items-center">
        <TeamList
          teamImage="https://encrypted-tbn2.gstatic.com/images?q=tbn:ANd9GcSFHHW4Akiua_Svk7bnbokp5e97rBorLuO9fEFGvIOUbnMVpAcekewvFev52NETcNrHagNHwJGJu3eKjZYQTpqucRecxRKMY6hs3A6UDMIiIw"
          teamLeader="신승민"
          teamTag="취미"
          teamName="세계여행"
          teamDescription="세계여행 갈사람?"
        />
        <TeamList />
        <TeamList />
        <TeamList />
      </div>
    </div>
  );
}
