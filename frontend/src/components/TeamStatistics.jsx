// src/components/TeamStatistics.jsx
import React from "react";

function fmtTime(d) {
  return d?.toLocaleTimeString("ko-KR", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}
function fmtDate(d) {
  return d?.toLocaleDateString("ko-KR", {
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "short",
  });
}

// 미니 막대 그래프
function MiniBar({ data, height = 100, radius = 12 }) {
  const max = Math.max(1, ...data.map((d) => d.count));
  const barGap = 12;
  const barW = 24;
  const width = data.length * (barW + barGap) + barGap;

  return (
    <div className="mt-6">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-[100px] drop-shadow-sm"
      >
        <defs>
          <linearGradient id="ts-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#9333EA" />
            <stop offset="50%" stopColor="#C084FC" />
            <stop offset="100%" stopColor="#E9D5FF" />
          </linearGradient>
          <linearGradient id="ts-glow" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.1" />
          </linearGradient>
          <filter id="shadow">
            <feDropShadow
              dx="0"
              dy="2"
              stdDeviation="3"
              floodColor="#9333EA"
              floodOpacity="0.2"
            />
          </filter>
        </defs>
        {data.map((d, i) => {
          const h = Math.max(8, Math.round((d.count / max) * (height - 24)));
          const x = barGap + i * (barW + barGap);
          const y = height - h - 18;
          return (
            <g key={`${d.y}-${d.m}`}>
              {/* 그림자/배경 바 */}
              <rect
                x={x}
                y={y + 2}
                width={barW}
                height={h}
                rx={radius}
                fill="#000000"
                opacity="0.08"
              />
              {/* 메인 바 */}
              <rect
                x={x}
                y={y}
                width={barW}
                height={h}
                rx={radius}
                fill="url(#ts-grad)"
                filter="url(#shadow)"
              />
              {/* 하이라이트 */}
              <rect
                x={x + 2}
                y={y + 2}
                width={barW - 4}
                height={Math.max(4, h - 4)}
                rx={radius - 2}
                fill="url(#ts-glow)"
              />
              <text
                x={x + barW / 2}
                y={height - 2}
                textAnchor="middle"
                fontSize="11"
                fontWeight="600"
                fill="#6B46C1"
              >
                {d.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

// 통계 카드 컴포넌트
function StatCard({ children, gradient, className = "" }) {
  return (
    <div
      className={`rounded-3xl ${gradient} p-8 shadow-lg hover:shadow-xl transition-all duration-300 mb-6 ${className}`}
    >
      {children}
    </div>
  );
}

// 다음 모임 카운트다운
function CountdownBadge({ dDay }) {
  if (dDay === 0)
    return (
      <span className="px-3 py-1 bg-red-100 text-red-700 rounded-full text-sm font-semibold animate-pulse">
        오늘
      </span>
    );
  if (dDay === 1)
    return (
      <span className="px-3 py-1 bg-orange-100 text-orange-700 rounded-full text-sm font-semibold">
        내일
      </span>
    );
  if (dDay <= 7)
    return (
      <span className="px-3 py-1 bg-yellow-100 text-yellow-700 rounded-full text-sm font-semibold">
        D-{dDay}
      </span>
    );
  return (
    <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-semibold">
      D-{dDay}
    </span>
  );
}

export default function TeamStatistics({ meetings = [] }) {
  const now = new Date();
  const THIS_Y = now.getFullYear();
  const THIS_M = now.getMonth();

  // 이번 달 회의 수
  const monthlyCount = React.useMemo(
    () =>
      meetings.filter(
        (m) =>
          m?.start instanceof Date &&
          m.start.getFullYear() === THIS_Y &&
          m.start.getMonth() === THIS_M
      ).length,
    [meetings, THIS_Y, THIS_M]
  );

  // 지난 달 회의 수
  const prevMonthCount = React.useMemo(() => {
    const prev = new Date(THIS_Y, THIS_M - 1, 1);
    const PY = prev.getFullYear();
    const PM = prev.getMonth();
    return meetings.filter(
      (m) =>
        m?.start instanceof Date &&
        m.start.getFullYear() === PY &&
        m.start.getMonth() === PM
    ).length;
  }, [meetings, THIS_Y, THIS_M]);

  // 변화(전월<3면 ±N회, 아니면 %; %는 300% 상한)
  const changeInfo = React.useMemo(() => {
    const diff = monthlyCount - prevMonthCount;
    if (prevMonthCount < 3) {
      const sign = diff > 0 ? "+" : diff < 0 ? "−" : "";
      const label = diff === 0 ? "변동 없음" : `${sign}${Math.abs(diff)}회`;
      const tone =
        diff > 0
          ? "text-emerald-600"
          : diff < 0
          ? "text-rose-500"
          : "text-slate-500";
      return { type: "delta", label, tone };
    }
    const raw = (diff / prevMonthCount) * 100;
    const pct = Math.max(-300, Math.min(300, Math.round(raw)));
    const label = `${pct > 0 ? "+" : ""}${pct}%`;
    const tone =
      pct > 0
        ? "text-emerald-600"
        : pct < 0
        ? "text-rose-500"
        : "text-slate-500";
    return { type: "percent", label, tone };
  }, [monthlyCount, prevMonthCount]);

  // 다음 모임
  const nextMeeting = React.useMemo(() => {
    const upcoming = meetings
      .filter((m) => m?.start instanceof Date && m.start > now)
      .sort((a, b) => a.start - b.start)[0];
    if (!upcoming) return null;
    const dayMs = 86400000;
    const dDay = Math.max(0, Math.ceil((upcoming.start - now) / dayMs));
    return {
      id: upcoming.id,
      title: upcoming.title,
      owner: upcoming.owner,
      date: fmtDate(upcoming.start),
      time: `${fmtTime(upcoming.start)} ~ ${fmtTime(upcoming.end)}`,
      dDay,
    };
  }, [meetings]);

  // 최근 6개월 막대 그래프 데이터
  const last6Months = React.useMemo(() => {
    const base = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(THIS_Y, THIS_M - i, 1);
      base.push({
        y: d.getFullYear(),
        m: d.getMonth(),
        label: `${d.getMonth() + 1}월`,
        count: 0,
      });
    }
    const counts = base.map((x) => ({ ...x }));
    meetings.forEach((mt) => {
      if (!(mt?.start instanceof Date)) return;
      counts.forEach((c) => {
        if (mt.start.getFullYear() === c.y && mt.start.getMonth() === c.m)
          c.count += 1;
      });
    });
    return counts;
  }, [meetings, THIS_Y, THIS_M]);

  // 전체 회의 수와 평균 계산
  const totalMeetings = meetings.length;
  const avgMonthly = React.useMemo(() => {
    if (last6Months.length === 0) return 0;
    const total = last6Months.reduce((sum, m) => sum + m.count, 0);
    return Math.round((total / 6) * 10) / 10;
  }, [last6Months]);

  return (
      <aside className="col-span-12 md:col-span-3">
        <div className="sticky top-2">
          <div className="flex flex-col gap-8 max-h-[calc(100vh-2rem)] overflow-y-auto overscroll-contain pr-1 pb-8 min-h-0">
          {/* 헤더 */}
          <div className="text-center py-4">
            <h2 className="text-2xl font-bold text-slate-800 mb-2">팀 통계</h2>
            <p className="text-slate-500 text-sm">Team Analytics</p>
          </div>
        </div>

        {/* 이번 달 회의 - 메인 카드 */}
        <StatCard
          gradient="bg-gradient-to-br from-purple-50 via-white to-purple-100"
          className="flex-1 border border-purple-100"
        >
          <div className="flex items-center gap-3 mb-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-purple-500 to-purple-600 flex items-center justify-center text-white text-xl">
              📊
            </div>
            <div>
              <h3 className="text-xl font-bold text-slate-800">이번 달 회의</h3>
              <p className="text-slate-500 text-sm">Monthly Meetings</p>
            </div>
          </div>

          <div className="flex items-end gap-4 mb-2">
            <p className="text-5xl font-black bg-gradient-to-r from-purple-600 to-purple-800 bg-clip-text text-transparent">
              {monthlyCount}
            </p>
            <div className="mb-2">
              <p className="text-slate-600 font-semibold">회</p>
              <p className={`text-sm font-semibold ${changeInfo.tone}`}>
                {changeInfo.label}
              </p>
            </div>
          </div>

          <MiniBar data={last6Months} />
        </StatCard>

        {/* 다음 모임 */}
        <StatCard
          gradient="bg-gradient-to-br from-emerald-50 via-white to-teal-50"
          className="flex-1 border border-emerald-100"
        >
          <div className="flex items-center gap-3 mb-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-white text-xl">
              📅
            </div>
            <div>
              <h3 className="text-xl font-bold text-slate-800">다음 모임</h3>
              <p className="text-slate-500 text-sm">Next Meeting</p>
            </div>
          </div>

          {nextMeeting ? (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-2">
                <h4 className="text-lg font-bold text-slate-800 leading-tight">
                  {nextMeeting.title}
                </h4>
                <CountdownBadge dDay={nextMeeting.dDay} />
              </div>
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-slate-600">
                  <svg
                    className="w-4 h-4"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z"
                    />
                  </svg>
                  <span className="font-medium">{nextMeeting.date}</span>
                </div>
                <div className="flex items-center gap-2 text-slate-600">
                  <svg
                    className="w-4 h-4"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z"
                    />
                  </svg>
                  <span className="font-medium">{nextMeeting.time}</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-8">
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-slate-100 flex items-center justify-center text-2xl">
                🗓️
              </div>
              <p className="text-slate-500 font-medium">다음 모임이 없습니다</p>
              <p className="text-slate-400 text-sm mt-1">
                No upcoming meetings
              </p>
            </div>
          )}
        </StatCard>

        {/* 요약 통계 */}
        <StatCard
          gradient="bg-gradient-to-br from-slate-50 via-white to-blue-50"
          className="border border-slate-200"
        >
          <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
            <span className="text-xl">📈</span>
            전체 요약
          </h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="text-center p-4 rounded-2xl bg-white/60">
              <p className="text-2xl font-black text-slate-700">
                {totalMeetings}
              </p>
              <p className="text-xs text-slate-500 font-semibold">총 회의</p>
            </div>
            <div className="text-center p-4 rounded-2xl bg-white/60">
              <p className="text-2xl font-black text-slate-700">{avgMonthly}</p>
              <p className="text-xs text-slate-500 font-semibold">월 평균</p>
            </div>
          </div>
        </StatCard>
      </div>
    </aside>
  );
}
