// 정보를 받아오기 위해 useState import
import { useRef, useState, useEffect } from "react";
// 서버로 요청을 보내기 위해 axios import
import axios from "@/apis/axiosInstance";

// Component import
import Select from "@/components/Select";
import { Button } from "@/components/Button";
import PlusButton from "@/components/PlusButton";
import TeamListCard from "@/components/TeamListCard";
import TeamInfoModal from "@/components/TeamInfoModal";
import TeamCreateModal from "@/components/TeamCreateModal";
import LoginRequiredModal from "@/components/LoginRequiredModal";
import { useNavigate, useLocation } from "react-router-dom";
import { openLoginModal } from "@/utils/loginModalBus";

import HobbyIcon from "@/assets/icon/hobby_icon.png";
import BusinessIcon from "@/assets/icon/business_icon.png";
import SelfDevIcon from "@/assets/icon/selfdev_icon.png";
import SocialIcon from "@/assets/icon/social_icon.png";
import AllIcon from "@/assets/icon/all_icon.png";
import UpScroll from "@/assets/icon/UpScroll.svg";

const TeamList = function () {
  //
  const [loading, setLoading] = useState(false); // 첫 로드/검색 버튼 로딩
  const [loadingMore, setLoadingMore] = useState(false); // 무한스크롤 다음 페이지 로딩
  //

  // 로그인 여부 판단
  const isAuthed =
    !!localStorage.getItem("userId") || !!localStorage.getItem("accessToken");

  // 로그인 요구 모달
  const [openLogin, setOpenLogin] = useState(false);

  // 공통 가드: 비로그인 시 모달, 로그인 시 콜백 실행
  const guard = (fn) => () => {
    if (!isAuthed) {
      setOpenLogin(true);
      return;
    }
    fn?.();
  };

  // 무한스크롤
  const scrollRef = useRef(null); // 스크롤 감시
  const sentinelRef = useRef(null); // 바닥 감시
  // TeamList를 받아오는 변수 teamList 변수 선언
  const [teamList, setTeamList] = useState([]);
  const [selected, setSelected] = useState(null);

  // 내팀 정보 가져오기
  const userId = localStorage.getItem("userId");
  const raw = localStorage.getItem(`myTeams:${userId}`);
  const parsed = raw ? JSON.parse(raw) : null;
  const acceptedSet = new Set(
    parsed?.teams
      ?.filter((t) => String(t.status).toUpperCase() === "ACCEPTED")
      .map((t) => Number(t.teamId ?? t.id ?? t.team_id)) ?? []
  );
  const pendedSet = new Set(
    parsed?.teams
      ?.filter((t) => String(t.status).toUpperCase() === "PENDING")
      .map((t) => Number(t.teamId ?? t.id ?? t.team_id)) ?? []
  );
  // ★ 플러스 버튼으로 여는 팀 생성 모달
  const [openCreate, setOpenCreate] = useState(false);

  const [userSearch, setUserSearch] = useState("");
  // 가져올 팀 목록에 대한 정보를 관리하는 변수 그룹화하여 선언
  const userSearchRef = useRef("");
  const [searchParams, setSearchParams] = useState({
    category: "",
    size: "10",
  });
  const [searchTarget, setSearchTarget] = useState("ALL"); // 리랜더링용
  const searchTargetRef = useRef("ALL"); // 서버로 요청용

  const [searchPage, setSearchPage] = useState(0);
  const page = useRef(0);
  const [hasNext, setHasNext] = useState(true);

  // 빠르게 카테고리 클릭 시 axios 요청 경합으로 인한 axios요청 error 해결을 위한 변수 선언
  const controllerRef = useRef(null);

  // select option 변수 선언
  const searchTargeOptions = [
    { value: "ALL", label: "전체" },
    { value: "TEAM_NAME", label: "팀명" },
    { value: "DESCRIPTION", label: "설명" },
  ];

  // category 변수 선언
  const categoryOptions = [
    { value: "", label: "전체보기", icon: AllIcon },
    { value: "BUSINESS", label: "비즈니스", icon: BusinessIcon },
    { value: "SELF_DEV", label: "자기개발", icon: SelfDevIcon },
    { value: "HOBBY", label: "취미", icon: HobbyIcon },
    { value: "SOCIAL", label: "소셜", icon: SocialIcon },
  ];

  const { state } = useLocation();
  const navigate = useNavigate();

  const handleUserSearch = function (event) {
    setUserSearch(event.target.value);
    userSearchRef.current = event.target.value;
  };

  // searchTarget의 값을 바꾸는 함수 handleSearchTarget 함수 선언
  const handleSearchTarget = function (value) {
    setSearchTarget(value); // UI 업데이트용
    searchTargetRef.current = value; // 검색 요청용
  };

  // category의 값을 바꾸는 함수 handleCategory 함수 선언
  const handleCategory = function (value) {
    if (value === "") {
      setUserSearch(""); // 상태 초기화 → input 비워짐
      userSearchRef.current = "";
      setSearchTarget("ALL");
      searchTargetRef.current = "ALL";
    }
    setSearchParams((preState) => ({
      ...preState,
      category: value,
    }));
  };
  const handleKeyDown = function (event) {
    if (event.key === "Enter") {
      fetchTeamList();
    }
  };

  const resetListState = () => {
    setTeamList([]);
    setSearchPage(0);
    page.current = 0;
    setHasNext(true);
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0; // 스크롤 맨 위로
    }
  };

  const fetchNextPage = async function () {
    // if (!hasNext) return;
    if (!hasNext || loadingMore) return; // 중복 호출 방지
    setLoadingMore(true);
    //
    page.current = searchPage + 1; // 현재페이지 + 1

    await axios({
      method: "GET",
      url: `/teams?keyword=${userSearchRef.current}&searchTarget=${searchTargetRef.current}&category=${searchParams.category}&page=${page.current}&size=10`,
    })
      .then((res) => {
        const data = res.data.content;
        setTeamList((prev) => [...prev, ...data]);
        setSearchPage(page.current);
        if (data.length < 10) setHasNext(false);
      })
      .catch((err) => console.log("에러발생", err)) //;
      //
      .finally(() => setLoadingMore(false));
    //
  };

  // axios 경합을 피하기 위한 이전 요청 cancel 함수 선언 (추가 했을때 생기는 문제가 있을까여...?)
  const cancelOngoing = () => {
    if (controllerRef.current) {
      controllerRef.current.abort(); // 이전 요청 취소
    }
  };

  const fetchTeamList = () => {
    // 이전 요청 취소
    cancelOngoing();
    // 새로운 컨트롤서 생성
    controllerRef.current = new AbortController();
    //
    setLoading(true);
    //
    resetListState();

    axios({
      method: "GET",
      url: `/teams?keyword=${userSearchRef.current}&searchTarget=${searchTargetRef.current}&category=${searchParams.category}&page=${page.current}&size=${searchParams.size}`,
      // axios 요청에 "취소 신호"를 연결하는 역할
      signal: controllerRef.current.signal,
    })
      .then((res) => {
        const data = res.data.content;
        setTeamList(data);

        setHasNext(data.length >= searchParams.size);

        // DOM 업데이트 직후 보정 (한 번 더)
        requestAnimationFrame(() => {
          if (scrollRef.current) scrollRef.current.scrollTop = 0;
        });
      })
      .catch((err) => {
        // 취소된 요청이면 로그 생략
        if (err.name === "CanceledError" || err.code === "ERR_CANCELED") return;
        console.log("에러 발생", err);
      }) //;
      //
      .finally(() => setLoading(false)); // ✨ 끝
    //
  };

  // scroll 올리기
  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({ top: 0, behavior: "smooth" }); // 최상단으로 부드럽게
  };

  useEffect(() => {
    return () => cancelOngoing();
  }, []);
  // onMounted일 때 서버로 TeamList를 받아오기 위해 useEffect 함수
  useEffect(() => {
    fetchTeamList();
  }, [searchParams.category, searchParams.size]);

  useEffect(() => {
    if (!sentinelRef.current || !scrollRef.current) return;

    const io = new IntersectionObserver(
      ([entry]) => {
        // if (entry.isIntersecting) fetchNextPage();
        if (entry.isIntersecting && !loadingMore) fetchNextPage();
        //
      },
      { root: scrollRef.current, threshold: 0.1 } // 10%만 보여도 호출
    );

    io.observe(sentinelRef.current); // 🔗 항상 최신 노드 관찰
    //   return () => io.disconnect();
    // }, [teamList]); // ← teamList 바뀔 때마다(=sentinel 재생성) 재연결
    return () => io.disconnect();
  }, [teamList, loadingMore]); // 로딩 상태 반영
  //

  useEffect(() => {
    if (state?.resetFilters) {
      setUserSearch("");
      userSearchRef.current = "";
      setSearchTarget("ALL");
      searchTargetRef.current = "ALL";
      setSearchParams((prev) => ({ ...prev, category: "" }));
      // 히스토리 state를 지워서 뒤로가기 시 다시 초기화되지 않게
      navigate(".", { replace: true, state: null });
    }
  }, [state, navigate]);

  return (
    <div className="flex h-[calc(100vh-70px)] bg-gray-50 max-w-7xl mx-auto">
      {/* 왼쪽 사이드바 - 카테고리 */}
      <div className="w-[200px] bg-white border-r border-gray-200 flex flex-col">
        <div className="p-6">
          <h2 className="text-xl font-bold text-gray-800 mb-6 ml-3">
            CATEGORY
          </h2>

          {/* 카테고리 목록 */}
          <div className="space-y-2">
            {categoryOptions.map((option) => (
              <div
                key={option.value}
                className={`flex items-center p-3 rounded-lg cursor-pointer transition-colors ${
                  searchParams.category === option.value
                    ? "bg-purple-100 text-purple-700"
                    : "text-gray-600 hover:bg-gray-100"
                }`}
                onClick={() => handleCategory(option.value)}
              >
                <img
                  src={option.icon}
                  alt={option.label}
                  className="w-5 h-5 mr-3"
                />
                <span className="font-medium">{option.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* 팀 생성 버튼 */}
        <div className="mt-auto p-6">
          <Button
            className="w-full bg-purple-600 hover:bg-purple-700 text-white rounded-lg py-3"
            onClick={guard(() => setOpenCreate(true))} // 가드 적용
          >
            팀 생성
          </Button>
        </div>
      </div>

      {/* 오른쪽 메인 콘텐츠 */}
      <div className="flex-1 flex flex-col">
        {/* 검색 영역 */}
        <div className="bg-white p-6">
          <div className="flex items-center gap-4 max-w-[1400px]">
            {/* 셀렉트 박스 */}
            <div className="shrink-0">
              <Select
                value={searchTarget}
                onValueChange={handleSearchTarget}
                options={searchTargeOptions}
                placeholder="전체"
                className="w-40 border border-gray-300 rounded-lg"
              />
            </div>

            {/* 검색바 */}
            <div className="flex items-center border border-gray-300 rounded-lg shadow-sm flex-1 max-w-[800px] h-[48px] bg-white overflow-hidden">
              {/* 검색 아이콘 */}
              <div className="flex items-center justify-center px-4 h-full">
                <svg
                  className="w-5 h-5 text-gray-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="m21 21-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                  />
                </svg>
              </div>

              {/* Input 필드 */}
              <input
                value={userSearch}
                maxLength={50}
                type="text"
                onChange={handleUserSearch}
                onKeyDown={handleKeyDown}
                placeholder={
                  userSearch ? userSearchRef.current : "검색어를 입력하세요."
                }
                className="flex-1 px-2 text-sm text-gray-700 outline-none bg-white"
              />
            </div>

            {/* 검색 버튼 */}
            <Button
              size="sm"
              variant="lavender"
              className="shrink-0 h-[48px] px-6 whitespace-nowrap rounded-lg"
              onClick={fetchTeamList}
            >
              검색
            </Button>
          </div>
        </div>

        {/* 팀 리스트 영역 - 스크롤 가능 */}
        <div
          ref={scrollRef}
          className="flex-1 overflow-y-auto p-6 bg-white hide-scrollbar"
        >
          <div className="max-w-6xl">
            {/* {teamList && teamList.length > 0 ? ( */}
            {loading ? (
              // 🔹 스켈레톤 (필요 개수 만큼 반복)
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-6 gap-y-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-[150px] rounded-lg bg-gray-100 animate-pulse"
                  />
                ))}
              </div>
            ) : teamList && teamList.length > 0 ? (
              //
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-6 gap-y-3">
                {teamList.map((team) => (
                  <TeamListCard
                    key={team.teamId}
                    team={team}
                    acceptedSet={acceptedSet}
                    pendedSet={pendedSet}
                    onCardClick={(team) => setSelected(team)}
                  />
                ))}
                <div ref={sentinelRef} className="h-1 col-span-full" />
                {/*  */}
                {/* 🔹 다음 페이지 로딩 스피너 */}
                {loadingMore && (
                  <div className="col-span-full py-6 flex justify-center">
                    <div className="h-6 w-6 rounded-full border-2 border-gray-300 border-t-gray-600 animate-spin" />
                  </div>
                )}
                {/*  */}
              </div>
            ) : (
              <div className="flex justify-center items-center h-64">
                <p className="text-gray-500 text-lg">팀이 없습니다.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 모달들 */}
      {!!selected && (
        <TeamInfoModal
          open={!!selected}
          team={selected}
          onClose={() => setSelected(null)}
          onRequireLogin={() => openLoginModal()}
        />
      )}

      <TeamCreateModal
        isOpen={openCreate}
        onClose={() => setOpenCreate(false)}
        onTeamCreated={() => {
          fetchTeamList();
        }}
      />

      <button
        type="button"
        aria-label="맨 위로"
        title="맨 위로"
        onClick={handleScroll}
        className="flex justify-center items-center fixed bottom-10 right-10 rounded-full w-8 h-8 bg-white shadow-2xl border border-teamColor"
      >
        <img src={UpScroll} alt="" />
      </button>

      {/* 로그인 요구 모달 */}
      <LoginRequiredModal
        open={openLogin}
        onClose={() => setOpenLogin(false)}
        onLogin={() => {
          setOpenLogin(false);
          openLoginModal(); // ⬅️ 헤더의 로그인 모달 오픈
        }}
      />
    </div>
  );
};

export default TeamList;
