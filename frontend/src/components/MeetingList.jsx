const MeetingList = function ({
  meetingDate = "",
  meetingTitle = "",
  meetingManger = "",
}) {
  return (
    <div className="flex justify-between items-center w-[900px] h-[50px] border border-teamColor rounded-full bg-white my-4 shadow-lg">
      <p className="ml-6">
        {meetingDate}_{meetingTitle}
      </p>
      <p className="mr-6">{meetingManger}</p>
    </div>
  );
};

export default MeetingList;
