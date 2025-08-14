// TeamMain2.jsx
import React, {
  useEffect,
  useMemo,
  useRef,
  useState,
  startTransition,
} from "react";
import axios from "@/apis/axiosInstance";
import { useParams, useNavigate } from "react-router-dom";
import { Calendar, Users, Lock, Unlock, Edit } from "lucide-react";
import TeamCalendar from "@/components/TeamCalendar";
import TeamSelectMeeting from "@/components/TeamSelectMeeting";
import CreateMeetingModal from "@/components/CreateMeetingModal";
import TeamEditModal from "@/components/TeamEditModal";
import TeamMeetingListAll from "@/components/TeamMeetingListAll";
import MemberRow from "@/components/TeamMemberRow";
import TeamStatistics from "@/components/TeamStatistics";
import { Button } from "@/components/Button";
import InviteLinkButton from "@/components/InviteLinkButton";
import { ensureMyTeams } from "../utils/myTeamsStore";
import { upsertById } from "../utils/upsertById";
import "@/styles/scrollbar.css";

// ---------- Util ----------
const toDate = (v) => (v ? new Date(v) : null);
const pad2 = (n) => String(n).padStart(2, "0");
const isSameDay = (a, b) =>
  a &&
  b &&
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate();

// 공통 에러 핸들러
const useAxiosErrorHandler = () => {
  const navigate = useNavigate();
  return (err, { context = "요청" } = {}) => {
    const status = err?.response?.status;
    if (status === 401) {
      // 세션 만료 등
      navigate("/auth/login", { replace: true });
      return {
        message: `${context} 실패 (로그인이 필요합니다)`,
        handled: true,
      };
    }
    if (status === 403 || status === 404) {
      // 권한 없음 / 리소스 없음
      navigate("/teams", { replace: true });
      return {
        message: `${context} 실패 (접근 권한 또는 리소스를 확인해 주세요)`,
        handled: true,
      };
    }
    // 네트워크/5xx/기타
    console.error(`${context} 실패:`, err);
    return {
      message: `${context} 실패${status ? ` (HTTP ${status})` : ""}`,
      handled: false,
    };
  };
};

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
  const [showAllMinutes, setShowAllMinutes] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [listType, setListType] = useState("members"); // "members" | "requests"
  const [delegateMode, setDelegateMode] = useState(false);
  const [delegating, setDelegating] = useState(false);

  const showRequests = listType === "requests";

  const handleAxiosError = useAxiosErrorHandler();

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

  // 미팅 카드 헤더 높이
  const rightHeaderRef = useRef(null);
  const [rightHeaderH, setRightHeaderH] = useState(0);

  const myUserId = Number(localStorage.getItem("userId") || 0);
  const isLeader = useMemo(
    () => team && Number(team.leaderId) === myUserId,
    [team, myUserId]
  );

  //
  const [kickedButton, setKickedButton] = useState(true);

  // API 래퍼
  const normalizeMeeting = (m) => {
    const start = toDate(m.start_time);
    const end =
      toDate(m.end_time) ||
      (start ? new Date(start.getTime() + 60 * 60 * 1000) : null);
    return {
      id: m.meeting_id,
      title: m.title,
      start,
      end,
      ownerId: m.creator_id,
      owner: m.creator_name,
      status: m.meeting_status,
    };
  };

  const apiGetTeam = async () => (await axios.get(`/teams/${teamId}`)).data;

  const apiGetMembers = async () =>
    (await axios.get(`/team-members/${teamId}`)).data ?? [];

  const apiGetRequests = async () => {
    // 리더만 접근 가능한 API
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
    return list.map(normalizeMeeting);
  };

  // Handlers
  const handleKick = (kickedTeamMemberId) => {
    axios
      .delete(`/team-members/${kickedTeamMemberId}`)
      .then(() => {
        setMembers((prev) =>
          prev.filter((m) => m.teamMemberId !== kickedTeamMemberId)
        );
      })
      .catch((error) => {
        const { message } = handleAxiosError(error, { context: "멤버 추방" });
        setErr(message);
      });
  };

  const acceptRequest = (teamMemberId) => {
    axios
      .patch(`/team-members/${teamMemberId}`)
      .then((res) => {
        setRequests((prev) =>
          prev.filter((m) => m.teamMemberId !== teamMemberId)
        );
        const newMember = res.data;
        setMembers((prev) => {
          const exists = prev.some(
            (mm) => Number(mm.userId) === Number(newMember.userId)
          );
          if (exists) return prev;
          return [
            ...prev,
            {
              teamMemberId: newMember.teamMemberId ?? null,
              userId: newMember.userId,
              nickname: newMember.nickname,
              birth: newMember.birth ?? null,
              gender: newMember.gender ?? null,
              profileImage: newMember.profileImage ?? null,
              joinedAt: newMember.joinedAt,
              isLeader: false,
            },
          ];
        });
      })
      .catch((error) => {
        const { message } = handleAxiosError(error, { context: "요청 승인" });
        setErr(message);
      });
  };

  const refuseRequest = (teamMemberId) => {
    axios
      .delete(`/team-members/${teamMemberId}`)
      .then(() => {
        setRequests((prev) =>
          prev.filter((m) => m.teamMemberId !== teamMemberId)
        );
      })
      .catch((error) => {
        const { message } = handleAxiosError(error, { context: "요청 거절" });
        setErr(message);
      });
  };

  const refreshMeetings = async () => {
    try {
      const mtgs = await apiGetMeetings();
      startTransition(() => {
        setMeetings(mtgs);
      });
    } catch (error) {
      const { message } = handleAxiosError(error, { context: "미팅 불러오기" });
      setErr(message);
    }
  };

  // 초기 로드
  useEffect(() => {
    if (!teamId) return;
    let alive = true;

    const bootstrap = async () => {
      try {
        setLoading(true);
        setErr("");

        // 1) 멤버십 확인
        let rawMembers;
        try {
          rawMembers = await apiGetMembers();
        } catch (error) {
          const { message, handled } = handleAxiosError(error, {
            context: "멤버 조회",
          });
          if (!handled) setErr(message);
          return;
        }
        if (!alive) return;

        const isMember = rawMembers.some(
          (m) => Number(m.userId) === Number(myUserId)
        );
        if (!isMember) {
          navigate("/teams", { replace: true });
          return;
        }

        // 2) 팀/미팅 병렬
        let t, mtgs;
        try {
          [t, mtgs] = await Promise.all([apiGetTeam(), apiGetMeetings()]);
        } catch (error) {
          const { message, handled } = handleAxiosError(error, {
            context: "팀/미팅 조회",
          });
          if (!handled) setErr(message);
          return;
        }
        if (!alive) return;

        // 3) 요청 목록(리더일 때만)
        let reqs = [];
        try {
          if (Number(t.leaderId) === Number(myUserId)) {
            reqs = await apiGetRequests();
          }
        } catch (error) {
          const { message } = handleAxiosError(error, {
            context: "요청 목록 조회",
          });
          setErr(message);
        }
        if (!alive) return;

        // 멤버 정규화 + 정렬
        const leaderId = t.leaderId;
        const normalizedMembers = rawMembers
          .map((m) => ({
            teamMemberId:
              m.teamMemberId ??
              m.team_member_id ??
              m["team_member_id "] ??
              null,
            userId: m.userId,
            nickname: m.nickname || "이름없음",
            email: m.email || "",
            profileImage: m.profileImage,
            joinedAt: m.joinedAt ?? null,
            isLeader: Number(m.userId) === Number(leaderId),
          }))
          .sort((a, b) =>
            a.isLeader === b.isLeader ? 0 : a.isLeader ? -1 : 1
          );

        setTeam(t);
        setMembers(normalizedMembers);
        setMeetings(mtgs);
        setRequests(reqs);

        mtgs.forEach((meeting) => {
          const open = meeting.status;

          if (open == "OPEN") {
            setKickedButton(false);
          }
        });
      } finally {
        alive && setLoading(false);
      }
    };

    bootstrap();
    return () => {
      alive = false;
    };
  }, [teamId, myUserId, navigate]);

  // ResizeObserver: 달력 컨테이너
  useEffect(() => {
    if (!calBoxRef.current) return;
    const ro = new ResizeObserver((entries) => {
      const h = entries?.[0]?.contentRect?.height || 0;
      setCalBoxHeight(h);
    });
    ro.observe(calBoxRef.current);
    return () => ro.disconnect();
  }, [showAllMinutes, meetings]);

  // ResizeObserver: 오른쪽 헤더
  useEffect(() => {
    if (!rightHeaderRef.current) return;
    const ro = new ResizeObserver((entries) => {
      const h = entries?.[0]?.contentRect?.height || 0;
      setRightHeaderH(h);
    });
    ro.observe(rightHeaderRef.current);
    return () => ro.disconnect();
  }, []);

  // 파일 프리뷰 revoke
  useEffect(() => {
    return () => {
      if (editForm.previewImage?.startsWith?.("blob:")) {
        URL.revokeObjectURL(editForm.previewImage);
      }
    };
  }, []);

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

  // 편집 초기값 만들기 - yang 추가
  const makeInitialEdit = (team) => ({
    name: team?.name || "",
    category: team?.category || "",
    description: team?.description || "",
    maxMembers: team?.maxMembers ?? "",
    previewImage: team?.profileImage || "",
    file: null,
    adminLocked: !!team?.adminLocked,
    deleteTeamImage: false, // 삭제 플래그
  });

  // 편집 상태 - yang 수정
  const [editForm, setEditForm] = useState(makeInitialEdit(null));

  // 기준 스냅샷 (팀이 바뀌면 재계산) - yang 추가
  const initialEdit = useMemo(() => makeInitialEdit(team), [team]);

  //  - yang 수정
  useEffect(() => {
    if (!team) return;
    setEditForm(initialEdit);
  }, [team, initialEdit]);

  // blob URL 정리 - yang 추가
  const revokeIfBlob = (url) => {
    if (url?.startsWith?.("blob:")) URL.revokeObjectURL(url);
  };

  // 모달 열기: 항상 현재 팀 기준 스냅샷으로 초기화 - yang 추가
  const openEdit = () => {
    revokeIfBlob(editForm.previewImage);
    setEditForm(initialEdit);
    setEditOpen(true);
  };

  // 모달 취소: 리셋 후 닫기 - yang 추가
  const handleCancelEdit = () => {
    revokeIfBlob(editForm.previewImage);
    setEditForm(initialEdit); // 리셋
    setEditOpen(false);
  };

  // 변경 여부 계산 - yang 추가
  const hasChanges = useMemo(() => {
    const f = editForm,
      i = initialEdit;
    const diffText = (a = "", b = "") => String(a).trim() !== String(b).trim();
    const diffNum = (a, b) => Number(a ?? "") !== Number(b ?? "");
    const diffBool = (a, b) => Boolean(a) !== Boolean(b);

    if (diffText(f.name, i.name)) return true;
    if (diffText(f.category, i.category)) return true;
    if (diffText(f.description, i.description)) return true;
    if (diffNum(f.maxMembers, i.maxMembers)) return true;
    if (diffBool(f.adminLocked, i.adminLocked)) return true;

    // 이미지 변경
    if (f.file) return true; // 새 파일 업로드
    if (f.deleteTeamImage) return true; // 삭제 요청

    return false;
  }, [editForm, initialEdit]);

  // 파일 선택 핸들러 - yang 수정
  const onFile = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setEditForm((p) => {
      revokeIfBlob(p.previewImage);
      return {
        ...p,
        file: f,
        previewImage: URL.createObjectURL(f),
        deleteTeamImage: false, // 새 파일 선택 시 삭제 플래그 해제
      };
    });
  };

  // 저장 로직: deleteImage/파일 전송 분기 - yang 수정
  const onSaveTeam = async () => {
    try {
      const payload = {
        name: editForm.name,
        category: editForm.category,
        description: editForm.description,
        maxMembers: Number(editForm.maxMembers),
        leader_id: team.leaderId,
        adminLocked: !!editForm.adminLocked,
      };

      const fd = new FormData();
      fd.append(
        "team",
        new Blob([JSON.stringify(payload)], { type: "application/json" })
      );

      if (editForm.deleteTeamImage) {
        fd.append("deleteImage", "true"); // 삭제만
      } else if (editForm.file) {
        fd.append("teamImage", editForm.file); // 업로드만
      }

      await axios.patch(`/teams/${teamId}`, fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      const t = await apiGetTeam();
      revokeIfBlob(editForm.previewImage);
      setTeam(t);
      setEditOpen(false);
    } catch (error) {
      const { message } = handleAxiosError(error, { context: "팀 정보 수정" });
      setErr(message || "수정 실패");
    }
  };

  // 팀 삭제
  const deleteTeam = function () {
    if (isLeader) {
      const result = confirm("정말 삭제하시겠습니까?");
      if (result) {
        axios({
          method: "DELETE",
          url: `teams/${teamId}`,
        })
          .then(() => {
            ensureMyTeams(myUserId);
            navigate("/teams");
          })
          .catch((err) => {
            console.log("에러발생", err);
          });
      }
    } else {
      alert("관리자만이 팀을 삭제 할 수 있습니다.");
    }
  };

  // 팀 탈퇴
  const leaveTeam = function () {
    const result = confirm("정말 탈퇴하시겠습니까?");
    if (result) {
      if (isLeader) {
        alert("관리자는 팀을 탈퇴 할 수 없습니다.");
      } else {
        axios({
          method: "DELETE",
          url: `/teams/${teamId}/team-members`,
        })
          .then(() => {
            ensureMyTeams(myUserId);
            navigate("/teams");
          })
          .catch((err) => console.log("에러 발생", err));
      }
    }
  };

  if (loading) return <div className="p-10 text-center">로딩 중…</div>;

  // 권한 위임
  const makeTeamFormData = (payload, file) => {
    const fd = new FormData();
    fd.append("team", JSON.stringify(payload));
    if (file) fd.append("teamImage", file);
    return fd;
  };

  const onChangeLeader = async (newLeaderId) => {
    try {
      if (!team) throw new Error("팀 정보를 먼저 불러오세요.");

      const payload = {
        leaderId: Number(newLeaderId),
      };

      const fd = makeTeamFormData(payload, null);

      await axios.patch(`/teams/${teamId}`, fd);

      // 최신 팀 정보 재조회 + 로컬 상태 반영
      const t = await apiGetTeam();
      setTeam(t);
      const newLeader = Number(t.leaderId);
      setMembers((prev) =>
        prev.map((m) => ({
          ...m,
          isLeader: Number(m.userId) === newLeader,
        }))
      );
    } catch (e) {
      const errText =
        e?.response?.data?.error ??
        e?.response?.data?.message ??
        "위임에 실패했습니다.";
      const { message } = handleAxiosError(e, { context: "팀 정보 수정" });
      setErr(message || errText);
      alert(errText);
      throw e;
    }
  };

  const handleDelegate = async (member) => {
    if (!isLeader || member.isLeader || delegating) return;
    if (!window.confirm(`${member.nickname}님에게 팀장 권한을 위임할까요?`))
      return;

    try {
      setDelegating(true);
      await onChangeLeader(member.userId);
      setDelegateMode(false);
      alert("팀장 권한이 위임되었습니다.");
    } catch {
      // onChangeLeader에서 에러 처리함
    } finally {
      setDelegating(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-blue-50/50 via-white to-purple-50/30">
      <main className="mx-auto max-w-[1440px] px-6 py-8 items-stretch">
        {/* 에러 배너 + 재시도 */}
        {err ? (
          <div className="mb-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-rose-700 flex items-center justify-between">
            <span className="text-sm font-medium">{err}</span>
            <div className="flex gap-2">
              <button
                className="rounded-lg border bg-white px-3 py-1 text-sm"
                onClick={() => {
                  setErr("");
                  refreshMeetings();
                }}
              >
                미팅 다시 불러오기
              </button>
            </div>
          </div>
        ) : null}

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
                    className="h-48 w-full object-cover transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" />
                </div>

                <div className="-mt-8 px-6 pb-6">
                  <div className="relative rounded-2xl border border-purple-100/50 bg-white/95 p-5 shadow-lg backdrop-blur-sm">
                    {isLeader && (
                      <button
                        type="button"
                        onClick={openEdit}
                        className="absolute right-4 top-4 rounded-xl p-2 transition-all duration-300 hover:bg-purple-100 active:scale-95"
                        title="팀 정보 수정"
                      >
                        <Edit className="h-4 w-4 text-gray-600" />
                      </button>
                    )}

                    <div className="mb-3 pr-12">
                      {" "}
                      {/* 🟢 pr-12 추가해서 버튼 공간 확보 */}
                      <div className="flex flex-col gap-2">
                        {" "}
                        {/* 🟢 세로 배치로 변경 */}
                        <h2 className="text-lg font-black text-gray-800 leading-tight">
                          {team?.name ?? "팀명"}
                        </h2>
                        <span
                          className={`self-start rounded-full px-3 py-1 text-[10px] font-bold ${
                            categoryStyle[
                              (team?.category || "")
                                .replaceAll("-", "_")
                                .toUpperCase()
                            ] ?? "bg-gray-100 text-gray-700"
                          }`}
                        >
                          #
                          {categoryLabel[
                            (team?.category || "")
                              .replaceAll("-", "_")
                              .toUpperCase()
                          ] ?? "카테고리"}
                        </span>
                      </div>
                    </div>

                    <p className="mb-4 text-sm text-gray-600 leading-relaxed break-all">
                      {team?.description ?? "팀 설명이 없습니다."}
                    </p>

                    <div className="flex items-center gap-4 text-gray-700">
                      <div className="flex items-center gap-2">
                        <div
                          className={`flex h-7 w-7 items-center justify-center rounded-lg 
                          ${
                            team?.locked
                              ? "bg-gradient-to-br from-purple-500 to-pink-400"
                              : "bg-gradient-to-br from-purple-500 to-emerald-400"
                          }`}
                        >
                          {team?.locked ? (
                            <Lock className="h-3 w-3 text-white" />
                          ) : (
                            <Unlock className="h-3 w-3 text-white" />
                          )}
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
                      {isLeader && (
                        <div>
                          <InviteLinkButton teamId={teamId} />
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 헤더 */}
            <div className="mt-8 flex items-center justify-between">
              {/* 좌측: 셀렉트 */}
              <div className="flex items-center gap-2">
                <select
                  id="listType"
                  className="rounded-xl border px-3 py-1.5 text-sm bg-white"
                  value={listType}
                  onChange={(e) => {
                    setListType(e.target.value); // "members" | "requests"
                    // 요청 목록으로 바꾸면 위임 모드 자동 OFF (혼동 방지)
                    if (e.target.value === "requests") setDelegateMode(false);
                  }}
                >
                  <option value="members">멤버 목록</option>
                  {isLeader && <option value="requests">요청 목록</option>}
                </select>
              </div>

              {/* 우측: 위임 모드 토글 (리더 & 멤버 보기일 때만) */}
              {kickedButton &&
                !showRequests &&
                isLeader &&
                listType === "members" && (
                  <button
                    onClick={() => setDelegateMode((v) => !v)}
                    className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-sm transition
                    ${
                      delegateMode
                        ? "border-purple-500 bg-purple-50 text-purple-700"
                        : "border-gray-200 hover:bg-gray-50"
                    }`}
                    disabled={delegating}
                    title="팀장 권한 위임 모드"
                    aria-pressed={delegateMode}
                  >
                    {delegateMode ? "위임 취소" : "팀장 위임"}
                  </button>
                )}
            </div>

            {/* 안내 배너 */}
            {delegateMode && listType === "members" && isLeader && (
              <div className="mt-2 rounded-xl bg-purple-50 px-3 py-2 text-sm text-purple-800">
                팀장 권한을 위임할 팀원을 선택하면 즉시 권한이 넘어갑니다.
              </div>
            )}

            {/* 목록 */}
            <div className="mt-4">
              <div className="space-y-3 overflow-y-auto pr-2 max-h-[72vh] pb-6 custom-scroll">
                {showRequests && isLeader
                  ? (requests ?? []).map((r) => (
                      <MemberRow
                        key={`req-${r.teamMemberId}`}
                        isLeader={false}
                        name={r.nickname}
                        avatar={r.profileImage}
                        mode="request"
                        teamMemberId={r.teamMemberId}
                        onAccept={acceptRequest}
                        onRefuse={refuseRequest}
                      />
                    ))
                  : (members ?? []).map((m) => (
                      <MemberRow
                        key={`mem-${m.teamMemberId}`}
                        isLeader={m.isLeader}
                        name={m.nickname}
                        avatar={m.profileImage}
                        kickedButton={kickedButton}
                        mode={
                          isLeader && !m.isLeader
                            ? delegateMode
                              ? "delegate"
                              : "kick"
                            : undefined
                        }
                        teamMemberId={m.teamMemberId}
                        email={m.email}
                        joinedAt={m.joinedAt}
                        onKick={
                          isLeader && !m.isLeader && !delegateMode
                            ? handleKick
                            : undefined
                        }
                        onDelegate={
                          isLeader && !m.isLeader && delegateMode
                            ? () => handleDelegate(m)
                            : undefined
                        }
                        onClickRow={
                          isLeader && !m.isLeader && delegateMode
                            ? () => handleDelegate(m)
                            : undefined
                        }
                      />
                    ))}
              </div>
            </div>
            {kickedButton &&
              (isLeader ? (
                <Button
                  size="sm"
                  variant="lavender"
                  onClick={deleteTeam}
                  className="mt-4 mr-auto"
                >
                  팀 삭제
                </Button>
              ) : (
                !isLeader && (
                  <Button
                    size="sm"
                    variant="lavender"
                    onClick={leaveTeam}
                    className="mt-4 mr-auto"
                  >
                    팀 탈퇴
                  </Button>
                )
              ))}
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
                    <div className="rounded-2xl border border-purple-100/50 bg-white/50 p-6 h-full max-h-[120vh] overflow-y-auto custom-scroll">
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
          {!showAllMinutes ? (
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
                <div className="space-y-4 overflow-y-auto pr-2 max-h-[120vh] min-h-[120vh] pb-2 custom-scroll">
                  {dayMeetings.length === 0 ? (
                    <div className="h-full rounded-2xl border border-purple-100/50 bg-white/95 p-8 text-center shadow-lg backdrop-blur-sm flex flex-col items-center justify-center">
                      <Calendar className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                      <div className="text-gray-500 font-medium">
                        선택한 날짜의 미팅이 없습니다.
                      </div>
                    </div>
                  ) : (
                    dayMeetings.map((m, idx) => {
                      const _fmt = (d) =>
                        d?.toLocaleTimeString("ko-KR", {
                          hour: "2-digit",
                          minute: "2-digit",
                          hour12: true,
                        }) ?? "--:--";
                      return (
                        <TeamSelectMeeting
                          key={`${m.id ?? "noid"}-${
                            m.start?.getTime?.() ?? idx
                          }`}
                          title={m.title}
                          time={`${_fmt(m.start)} ~ ${_fmt(m.end)}`}
                          ownerId={m.ownerId}
                          owner={m.owner}
                          start={m.start}
                          end={m.end}
                          teamId={teamId}
                          meetingId={m.id}
                          meetingStatus={m.status}
                        />
                      );
                    })
                  )}
                </div>
              </div>
            </aside>
          ) : (
            <TeamStatistics meetings={meetings} />
          )}
        </div>
      </main>

      {/* 회의 생성 모달 */}
      <CreateMeetingModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        meetings={meetings}
        onCreated={(createdRaw) => {
          const created = normalizeMeeting(createdRaw);
          setTimeout(() => {
            startTransition(() => {
              setMeetings((prev) => upsertById(prev, created));
            });
          }, 0);
          setTimeout(refreshMeetings, 0);
        }}
      />

      {/* 팀 정보 수정 모달 */}
      {editOpen && isLeader && (
        <TeamEditModal
          open={editOpen && isLeader}
          form={editForm}
          hasChanges={hasChanges}
          minMembersAllowed={Math.max(2, Number(team?.currentMembers ?? 0))}
          onChange={(key, value) =>
            setEditForm((prev) => ({ ...prev, [key]: value }))
          }
          onFileChange={onFile}
          onSubmit={onSaveTeam}
          onCancel={handleCancelEdit}
        />
      )}
    </div>
  );
}
