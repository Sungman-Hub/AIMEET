import { useNavigate } from "react-router-dom";

const MeetingList = function ({
  teamId = "",
  meetingId = "",
  meetingDate = "",
  meetingTitle = "",
  meetingManger = "",
}) {
  const navigate = useNavigate();
  const goSummary = function () {
    console.log(meetingId);
    navigate(`/teams/${teamId}/meetingMinutes/${meetingId}`);
  };
  return (
    <div
      onClick={goSummary}
      className="cursor-pointer flex justify-between items-center w-full h-[50px] border border-teamColor rounded-full bg-white my-4 shadow-lg"
    >
      <p className="ml-6">
        {meetingDate}_{meetingTitle}
      </p>
      <p className="mr-6">{meetingManger}</p>
    </div>
  );
};

export default MeetingList;
