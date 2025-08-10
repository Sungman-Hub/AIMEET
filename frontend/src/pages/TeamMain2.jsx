// TeamMain2.jsx
import React, { useEffect, useMemo, useRef, useState } from "react";
import axios from "@/apis/axiosInstance";
import { useParams, useNavigate } from "react-router-dom";
import { Calendar, Users, Lock, Edit, Crown } from "lucide-react";
import TeamCalendar from "@/components/TeamCalendar";
import TeamSelectMeeting from "@/components/TeamSelectMeeting";
import CreateMeetingModal from "@/components/CreateMeetingModal";
import TeamEditModal from "@/components/TeamEditModal";
import TeamMeetingListAll from "@/components/TeamMeetingListAll";

// ---------- Util ----------
const toDate = (v) => (v ? new Date(v) : null);
const pad2 = (n) => String(n).padStart(2, "0");
const fmtHM = (d) => `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
const isSameDay = (a, b) =>
  a &&
  b &&
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate();

// ---------- UI ----------
function MemberRow({ isLeader, name, email, avatar }) {
  return (
    <div className="group flex items-center gap-4 rounded-2xl border border-purple-100/50 bg-gradient-to-r from-white via-blue-50/20 to-purple-50/10 px-4 py-4 shadow-sm transition-all duration-300 hover:shadow-md hover:scale-[1.01] backdrop-blur-sm">
      <div className="relative">
        <img
          src={avatar}
          alt="member"
          className="h-12 w-12 rounded-full object-cover ring-2 ring-purple-100 group-hover:ring-purple-300 transition-all duration-300"
        />
        {isLeader && (
          <div className="absolute -top-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-yellow-400 to-orange-500 shadow-lg">
            <Crown className="h-3 w-3 text-white" />
          </div>
        )}
      </div>
      <div className="flex min-w-0 flex-col">
        <span className="flex items-center gap-2 truncate text-sm font-bold text-gray-800">
          {name}
          {isLeader && (
            <span className="text-xs font-medium text-orange-600 bg-orange-100 px-2 py-0.5 rounded-full">
              리더
            </span>
          )}
        </span>
        <span className="truncate text-xs text-gray-500 font-medium">
          {email}
        </span>
      </div>
    </div>
  );
}

// ---------- 메인 ----------
export default function TeamMain2() {
  const { teamId } = useParams();
  const navigate = useNavigate();

  // 서버 데이터
  const [team, setTeam] = useState(null);
  const [members, setMembers] = useState([]);
  const [requests, setRequests] = useState([]);
  const [meetings, setMeetings] = useState([]);

  // UI 상태
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [showRequests, setShowRequests] = useState(false);
  const [showAllMinutes, setShowAllMinutes] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);

  // 뱃지 스타일 매핑
  const categoryStyle = {
    BUSINESS: "bg-indigo-100 text-indigo-700",
    HOBBY: "bg-green-100 text-green-700",
    SOCIAL: "bg-yellow-100 text-yellow-700",
    SELF_DEV: "bg-pink-100 text-pink-700",
  };
  const categoryLabel = {
    BUSINESS: "비즈니스",
    HOBBY: "취미",
    SOCIAL: "소셜",
    SELF_DEV: "자기개발",
  };

  // 달력 카드 높이를 관찰해서 다른 패널에도 동일 적용
  const calBoxRef = useRef(null);
  const [calBoxHeight, setCalBoxHeight] = useState(0);
  // 미팅 카드 높이
  const rightHeaderRef = useRef(null);
  const [rightHeaderH, setRightHeaderH] = useState(0);

  const myUserId = Number(localStorage.getItem("userId") || 0);
  const isLeader = useMemo(
    () => team && Number(team.leaderId) === myUserId,
    [team, myUserId]
  );

  // APIs
  const apiGetTeam = async () => (await axios.get(`/teams/${teamId}`)).data;
  const apiGetMembers = async () =>
    (await axios.get(`/team-members/${teamId}`)).data ?? [];
  const apiGetRequests = async () => {
    try {
      const { data } = await axios.get(
        `/team-members/${teamId}/member-requests`
      );
      return data ?? [];
    } catch (e) {
      if (e?.response?.status === 403) return [];
      throw e;
    }
  };
  const apiGetMeetings = async () => {
    const { data } = await axios.get(`/teams/${teamId}/meetings`);
    const list = data ?? [];
    return list.map((m) => {
      const start = toDate(m.start_time ?? m.startTime);
      const end =
        toDate(m.end_time ?? m.endTime) ||
        (start ? new Date(start.getTime() + 60 * 60 * 1000) : null);
      return {
        id: m.meeting_id ?? m.id,
        title: m.title,
        start,
        end,
        owner: m.creator_name ?? m.creatorName,
        status: m.status ?? null,
      };
    });
  };

  // 초기 로드
  useEffect(() => {
    if (!rightHeaderRef.current) return;
    const ro = new ResizeObserver((entries) => {
      const h = entries?.[0]?.contentRect?.height || 0;
      setRightHeaderH(h);
    });
    ro.observe(rightHeaderRef.current);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!teamId) return;
    let alive = true;
    (async () => {
      try {
        setLoading(true);
        setErr("");
        const t = await apiGetTeam();
        if (!alive) return;
        setTeam(t);

        const [rawMembers, mtgs] = await Promise.all([
          apiGetMembers(),
          apiGetMeetings(),
        ]);

        let reqs = [];
        if (Number(t.leaderId) === myUserId) reqs = await apiGetRequests();

        if (!alive) return;

        const leaderId = t.leaderId;
        const normalized = rawMembers
          .map((m) => ({
            userId: m.userId,
            nickname: m.nickname || m.userName || "이름없음",
            email:
              m.email || m.userEmail || m.providerEmail || m.loginEmail || "",
            profileImage: m.profileImage,
            isLeader: Number(m.userId) === Number(leaderId),
          }))
          .sort((a, b) =>
            a.isLeader === b.isLeader ? 0 : a.isLeader ? -1 : 1
          );

        setMembers(normalized);
        setMeetings(mtgs);
        setRequests(reqs);
      } catch (e) {
        console.error(e);
        setErr("데이터를 불러오지 못했습니다.");
      } finally {
        alive && setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [teamId, myUserId]);

  // 달력 박스 높이 동기화
  useEffect(() => {
    if (!calBoxRef.current) return;
    const ro = new ResizeObserver((entries) => {
      const h = entries?.[0]?.contentRect?.height || 0;
      setCalBoxHeight(h);
    });
    ro.observe(calBoxRef.current);
    return () => ro.disconnect();
  }, [showAllMinutes, meetings]);

  // 날짜별 미팅
  const dayMeetings = useMemo(
    () =>
      meetings
        .filter((m) => m.start && isSameDay(m.start, selectedDate))
        .sort((a, b) => a.start - b.start),
    [meetings, selectedDate]
  );

  // 이벤트
  const handleDateSelect = (value) =>
    value && setSelectedDate(value instanceof Date ? value : new Date(value));

  const refreshMeetings = async () => {
    try {
      const mtgs = await apiGetMeetings();
      setMeetings(mtgs);
    } catch (e) {
      console.error(e);
    }
  };

  // 관리자 토글
  const ToggleSwitch = () =>
    !isLeader ? null : (
      <button
        type="button"
        onClick={() => setShowRequests((prev) => !prev)}
        title="요청 목록 보기"
        className={`relative h-7 w-14 p-0.5 rounded-full shadow-inner transition-colors duration-300 ${
          showRequests
            ? "bg-gradient-to-r from-[#A594E0] to-[#8B74C9]"
            : "bg-gray-300"
        }`}
      >
        <span
          className={`absolute top-0.5 left-0.5 h-6 w-6 rounded-full bg-white shadow-lg transition-transform duration-300 ease-out ${
            showRequests ? "translate-x-7" : "translate-x-0"
          }`}
        />
      </button>
    );

  // 팀 정보 수정 모달 상태
  const [editForm, setEditForm] = useState({
    name: "",
    category: "",
    description: "",
    maxMembers: "",
    previewImage: "",
    file: null,
  });

  useEffect(() => {
    if (!team) return;
    setEditForm({
      name: team.name || "",
      category: team.category || "",
      description: team.description || "",
      maxMembers: team.maxMembers ?? "",
      previewImage: team.profileImage || "",
      file: null,
    });
  }, [team]);

  const onFile = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setEditForm((p) => ({
      ...p,
      file: f,
      previewImage: URL.createObjectURL(f),
    }));
  };

  const onSaveTeam = async () => {
    try {
      const payload = {
        name: editForm.name,
        category: editForm.category,
        description: editForm.description,
        maxMembers: Number(editForm.maxMembers),
        leader_id: team.leaderId,
        adminLocked: true,
      };
      const fd = new FormData();
      fd.append(
        "team",
        new Blob([JSON.stringify(payload)], { type: "application/json" })
      );
      if (editForm.file) fd.append("teamImage", editForm.file);
      await axios.patch(`/teams/${teamId}`, fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      const t = await apiGetTeam();
      setTeam(t);
      setEditOpen(false);
    } catch (e) {
      console.error(e);
      alert("수정 실패");
    }
  };

  const rightListH = Math.max(0, (calBoxHeight || 0) - rightHeaderH - 12);

  if (loading) return <div className="p-10 text-center">로딩 중…</div>;
  if (err) return <div className="p-10 text-center text-red-500">{err}</div>;

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-blue-50/50 via-white to-purple-50/30">
      <main className="mx-auto max-w-[1440px] px-6 py-8 items-stretch">
        {/* 같은 행 높이 공유 */}
        <div className="grid grid-cols-12 gap-8 items-stretch">
          {/* Left */}
          <aside className="col-span-12 md:col-span-3 flex flex-col min-h-0">
            {/* 팀 카드 */}
            <div className="group relative overflow-hidden rounded-3xl bg-white shadow-xl border border-purple-100/50 backdrop-blur-sm transition-all duration-500 hover:shadow-2xl">
              <div className="absolute inset-0 bg-gradient-to-br from-blue-400/5 to-purple-400/5" />
              <div className="relative">
                <div className="relative overflow-hidden">
                  <img
                    src={team?.profileImage}
                    alt="group"
                    className="h-48 w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" />
                </div>

                <div className="-mt-8 px-6 pb-6">
                  <div className="relative rounded-2xl border border-purple-100/50 bg-white/95 p-5 shadow-lg backdrop-blur-sm">
                    {isLeader && (
                      <button
                        type="button"
                        onClick={() => setEditOpen(true)}
                        className="absolute right-4 top-4 rounded-xl p-2 transition-all duration-300 hover:bg-purple-100 active:scale-95"
                        title="팀 정보 수정"
                      >
                        <Edit className="h-4 w-4 text-gray-600" />
                      </button>
                    )}

                    <div className="mb-3 flex items-center gap-3">
                      <h2 className="text-lg font-black text-gray-800 leading-tight">
                        {team?.name ?? "팀명"}
                      </h2>
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-bold ${
                          categoryStyle[team?.category] ??
                          "bg-gray-100 text-gray-700"
                        }`}
                      >
                        #{categoryLabel[team?.category] ?? "카테고리"}
                      </span>
                    </div>

                    <p className="mb-4 text-sm text-gray-600 leading-relaxed">
                      {team?.description ?? "팀 설명이 없습니다."}
                    </p>

                    <div className="flex items-center gap-4 text-gray-700">
                      <div className="flex items-center gap-2">
                        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-gray-400 to-gray-600">
                          <Lock className="h-3 w-3 text-white" />
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-[#A594E0] to-[#8B74C9]">
                          <Users className="h-3 w-3 text-white" />
                        </div>
                        <span className="text-sm font-bold">
                          <span className="text-purple-600">
                            {team?.currentMembers ?? "-"}
                          </span>
                          <span className="text-gray-400 mx-1">/</span>
                          <span className="text-gray-600">
                            {team?.maxMembers ?? "-"}
                          </span>
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 멤버/요청 헤더 */}
            <div className="mt-8 flex items-center justify-between">
              <h3 className="text-lg font-black text-gray-800">
                {showRequests && isLeader ? (
                  <span className="flex items-center gap-2">
                    요청 목록
                    <div className="h-2 w-2 rounded-full bg-orange-400 animate-pulse" />
                  </span>
                ) : (
                  "멤버 목록"
                )}
              </h3>
              <ToggleSwitch />
            </div>

            {/* 목록 */}
            <div className="mt-4 hidden md:block">
              <div className="space-y-3 overflow-y-auto pr-2 max-h-[72vh]">
                {showRequests && isLeader
                  ? (requests ?? []).map((r, i) => (
                      <MemberRow
                        key={`req-${r.teamMemberId ?? r.userId ?? i}`}
                        isLeader={false}
                        name={r.nickname}
                        email={r.email}
                        avatar={r.profileImage}
                      />
                    ))
                  : (members ?? []).map((m) => (
                      <MemberRow
                        key={`${m.userId}-${m.isLeader ? "leader" : "member"}`}
                        isLeader={m.isLeader}
                        name={m.nickname}
                        email={m.email}
                        avatar={m.profileImage}
                      />
                    ))}
              </div>
            </div>
          </aside>

          {/* Center */}
          <section className="col-span-12 md:col-span-6">
            <div className="relative overflow-hidden rounded-3xl border border-purple-100/50 bg-white/95 shadow-xl backdrop-blur-sm h-full">
              <div className="absolute inset-0 bg-gradient-to-br from-blue-400/5 to-purple-400/5" />
              <div className="relative p-6 h-full flex flex-col">
                <div className="mb-6 flex items-center justify-between">
                  <h2 className="text-xl font-black text-gray-800">
                    일정 관리
                  </h2>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      className="rounded-xl bg-gradient-to-r from-blue-100 to-purple-100 px-5 py-2.5 text-sm font-bold text-[#8B74C9] shadow-sm transition-all duration-300 hover:shadow-md hover:scale-105 active:scale-95"
                      onClick={() => setShowAllMinutes((p) => !p)}
                    >
                      {showAllMinutes ? "달력 보기" : "전체 회의록"}
                    </button>
                    <button
                      type="button"
                      className="rounded-xl bg-gradient-to-r from-[#A594E0] to-[#8B74C9] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition-all duration-300 hover:shadow-md hover:scale-105 active:scale-95"
                      onClick={() => setIsModalOpen(true)}
                    >
                      회의 생성
                    </button>
                  </div>
                </div>

                {/* 컨텐츠 */}
                <div className="flex-1 min-h-0">
                  {showAllMinutes ? (
                    // 전체 회의록일 때만 스크롤 + 최대 높이 제한
                    <div className="rounded-2xl border border-purple-100/50 bg-white/50 p-6 h-full max-h-[120vh] overflow-y-auto">
                      {meetings.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-20">
                          <Calendar className="h-16 w-16 text-gray-300 mb-4" />
                          <div className="text-gray-500 font-medium">
                            등록된 회의록이 없습니다.
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-4">
                          <TeamMeetingListAll teamId={teamId} />
                        </div>
                      )}
                    </div>
                  ) : (
                    <div
                      ref={calBoxRef}
                      className="rounded-2xl border border-purple-100/50 bg-white/50 p-4"
                      style={{ maxHeight: "150vh" }}
                    >
                      <TeamCalendar
                        meetings={meetings}
                        onDateSelect={handleDateSelect}
                        selectedDate={selectedDate}
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* Right */}
          {!showAllMinutes && (
            <aside className="col-span-12 md:col-span-3 h-full flex flex-col min-h-0">
              <div className="rounded-3xl h-full flex flex-col min-h-0">
                {/* 헤더 */}
                <div
                  ref={rightHeaderRef}
                  className="mb-4 flex items-center gap-3"
                >
                  <div className="rounded-2xl bg-gradient-to-r from-[#A594E0] to-[#8B74C9] p-3 shadow-lg">
                    <Calendar className="h-6 w-6 text-white" />
                  </div>
                  <div>
                    <div className="text-xl font-black text-gray-800">
                      {selectedDate.getFullYear()}.
                      {pad2(selectedDate.getMonth() + 1)}.
                      {pad2(selectedDate.getDate())}
                    </div>
                    <div className="text-sm font-medium text-gray-600">
                      {selectedDate.toLocaleDateString("ko-KR", {
                        weekday: "long",
                      })}
                    </div>
                  </div>
                </div>

                {/* 고정 상한 + 독립 스크롤 */}
                <div className="space-y-4 overflow-y-auto pr-2 max-h-[120vh] min-h-[120vh]">
                  {dayMeetings.length === 0 ? (
                    <div className="h-full rounded-2xl border border-purple-100/50 bg-white/95 p-8 text-center shadow-lg backdrop-blur-sm flex flex-col items-center justify-center">
                      <Calendar className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                      <div className="text-gray-500 font-medium">
                        선택한 날짜의 미팅이 없습니다.
                      </div>
                    </div>
                  ) : (
                    dayMeetings.map((m, idx) => {
                      const start = m.start ? fmtHM(m.start) : "--:--";
                      const end = m.end ? fmtHM(m.end) : "--:--";
                      return (
                        <TeamSelectMeeting
                          key={`${m.id ?? "noid"}-${
                            m.start?.getTime?.() ?? idx
                          }`}
                          title={m.title}
                          time={`${m.start.toLocaleString()} ~ ${m.end.toLocaleTimeString(
                            [],
                            { hour: "2-digit", minute: "2-digit" }
                          )}`}
                          owner={m.owner}
                          start={m.start}
                          end={m.end}
                          teamId={teamId}
                          meetingId={m.id}
                        />
                      );
                    })
                  )}
                </div>
              </div>
            </aside>
          )}
        </div>
      </main>

      {/* 회의 생성 모달 */}
      <CreateMeetingModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onCreated={() => {
          setIsModalOpen(false);
          refreshMeetings();
        }}
      />

      {/* 팀 정보 수정 모달 */}
      {editOpen && isLeader && (
        <TeamEditModal
          open={editOpen && isLeader}
          form={editForm}
          onChange={(key, value) =>
            setEditForm((prev) => ({ ...prev, [key]: value }))
          }
          onFileChange={onFile}
          onSubmit={onSaveTeam}
          onCancel={() => setEditOpen(false)}
        />
      )}
    </div>
  );
}
