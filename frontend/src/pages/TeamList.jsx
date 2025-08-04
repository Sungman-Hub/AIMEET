// 정보를 받아오기 위해 useState import
import { useRef, useState, useEffect } from "react";
// 서버로 요청을 보내기 위해 axios import
import axios from "@/apis/axiosInstance";

// Component import
import Select from "@/components/Select";
import { Button } from "@/components/Button";
import TeamListPurple from "@/assets/icon/team_list_purple.svg";
import TeamListBlack from "@/assets/icon/team_list_black.svg";
import TeamBoxPurple from "@/assets/icon/team_box_purple.svg";
import TeamBoxBlack from "@/assets/icon/team_box_black.svg";
import PlusButton from "@/components/PlusButton"; // ★ 추가
import TeamBoxCard from "@/components/TeamBoxCard";
import TeamListCard from "@/components/TeamListCard";
import TeamInfoModal from "@/components/TeamInfoModal";
import TeamCreateModal from "@/components/TeamCreateModal"; // ★ 추가

const TeamList = function () {
  // TeamList를 보여주는 형태를 알기 위한 isBox 변수 선언
  const [isBox, setIsBox] = useState(true);

  // TeamList를 받아오는 변수 teamList 변수 선언
  const [teamList, setTeamList] = useState(null);
  const [selected, setSelected] = useState(null);

  // ★ 플러스 버튼으로 여는 팀 생성 모달
  const [openCreate, setOpenCreate] = useState(false);

  // 가져올 팀 목록에 대한 정보를 관리하는 변수 그룹화하여 선언
  const userSearch = useRef("");
  const [searchParams, setSearchParams] = useState({
    category: "HOBBY",
    page: "1",
    size: "10",
  });
  const [searchTarget, setSearchTarget] = useState("ALL"); // 리랜더링용
  const searchTargetRef = useRef("ALL"); // 서버로 요청용

  // select option 변수 선언
  const searchTargeOptions = [
    { value: "ALL", label: "전체" },
    { value: "TEAM_NAME", label: "팀명" },
    { value: "DESCRIPTION", label: "설명" },
  ];

  // category 변수 선언
  const categoryOptions = [
    { value: "HOBBY", label: "취미" },
    { value: "BUSINESS", label: "비지니스" },
    { value: "SELF_DEV", label: "자기개발" },
    { value: "SOCIAL", label: "사교모임" },
  ];

  // searchTarget의 값을 바꾸는 함수 handleSearchTarget 함수 선언
  const handleSearchTarget = function (value) {
    setSearchTarget(value); // UI 업데이트용
    searchTargetRef.current = value; // 검색 요청용
  };

  // category의 값을 바꾸는 함수 handleCategory 함수 선언
  const handleCategory = function (value) {
    setSearchParams((preState) => ({
      ...preState,
      category: value,
    }));
  };

  // onMounted일 때 서버로 TeamList를 받아오기 위해 useEffect 함수
  useEffect(() => {
    axios({
      method: "GET",
      url: `/teams?keyword=${userSearch.current}&searchTarget=${
        searchTargetRef.current
      }&category=${searchParams.category}&page=${searchParams.page - 1}&size=${
        searchParams.size
      }`,
    })
      .then((res) => {
        setTeamList(res.data.content);
      })
      .catch((err) => {
        console.log("에러 발생", err);
        console.log(
          `/teams?keyword=${userSearch.current}&searchTarget=${
            searchTargetRef.current
          }&category=${searchParams.category}&page=${
            searchParams.page - 1
          }&size=${searchParams.size}`
        );
      });
  }, [searchParams.category, searchParams.page, searchParams.size]);

  return (
    <div className="flex flex-col justify-center items-center">
      <div className="flex justify-center mt-6">
        <div className="flex items-center border-2 border-[#A593E0] rounded-full shadow-md w-[600px] max-w-[700px] h-[40px] bg-white overflow-hidden">
          {/* 왼쪽 Select 박스 */}
          <div className="flex items-center px-4 border-r border-gray-300 h-full min-w-[120px]">
            <Select
              value={searchTarget}
              onValueChange={handleSearchTarget}
              options={searchTargeOptions}
              placeholder={searchTarget}
              className="rounded-full border-none shadow-none outline-non focus:outline-none focus:ring-0 focus:border-none"
            />
          </div>

          {/* 오른쪽 Input 필드 */}
          <input
            type="text"
            placeholder="검색어를 입력하세요"
            className="flex-1 px-4 text-sm text-gray-700 outline-none bg-white"
          />
        </div>
        <Button
          size="sm"
          variant="lavender"
          className="shrink-0 ml-8 h-[40px] px-4 whitespace-nowrap rounded-xl"
          onClick={useEffect}
        >
          검색
        </Button>
        <img
          src={isBox ? TeamBoxPurple : TeamBoxBlack}
          alt=""
          className="ml-6 cursor-pointer"
          onClick={() => setIsBox(!isBox)}
        />
        <img
          src={isBox ? TeamListBlack : TeamListPurple}
          alt=""
          className="ml-3 cursor-pointer"
          onClick={() => setIsBox(!isBox)}
        />
      </div>
      <div className="flex border-2 bg-white border-teamColor justify-between items-center w-[1000px] h-[40px] mt-12 rounded-full">
        {categoryOptions.map((option) => (
          <p
            key={option.value}
            onClick={() => handleCategory(option.value)} // 클릭 시 선택된 카테고리로 업데이트
            className={`mx-12 cursor-pointer ${
              searchParams.category === option.value ? "font-bold" : ""
            }`} // 선택된 카테고리만 bold 처리
          >
            {option.label}
          </p>
        ))}
      </div>
      <div className="max-w-[1000px] mx-auto px-4 mt-12">
        {teamList && teamList.length > 0 ? (
          isBox ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-[100px] gap-y-6 justify-items-center">
              {teamList.map((team) => (
                <TeamBoxCard
                  key={team.teamId}
                  team={team}
                  onCardClick={(t) => setSelected(t)}
                />
              ))}
            </div>
          ) : (
            <div className="flex flex-col justify-center items-center">
              {teamList.map((team) => (
                <TeamListCard
                  key={team.teamId}
                  team={team}
                  onCardClick={(t) => setSelected(t)}
                />
              ))}
            </div>
          )
        ) : (
          <p>팀이 없습니다.</p>
        )}
      </div>
      <TeamInfoModal
        open={!!selected}
        team={selected}
        onClose={() => setSelected(null)}
        onRequestJoin={(id) => {
          console.log("참여 요청:", id);
          setSelected(null);
        }}
      />

      {/* ▼▼▼ 플러스 버튼 & 팀 생성 모달 ▼▼▼ */}
      <div className="absolute bottom-4 right-4">
        <PlusButton onClick={() => setOpenCreate(true)} />
      </div>
      <TeamCreateModal
        isOpen={openCreate}
        onClose={() => setOpenCreate(false)}
        /* 필요하다면 다른 props 전달 */
      />
    </div>
  );
};

export default TeamList;
