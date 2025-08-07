import axios from "@/apis/axiosInstance";

const KEY = (userId) => `myTeams:${userId}`;
const DEFAULT_TTL = 30 * 60 * 1000; // 30분

export function loadMyTeams(userId) {
    const raw = localStorage.getItem(KEY(userId));
    if (!raw) return null;
    try {
        return JSON.parse(raw); // { updatedAt, teams: [{ teamId, state, role? }] }
    } catch {
        return null;
    }
}

export function saveMyTeams(userId, teams) {
    localStorage.setItem(
        KEY(userId),
        JSON.stringify({ updatedAt: Date.now(), teams })
    );
}

export function clearMyTeams(userId) {
    localStorage.removeItem(KEY(userId));
}

export function isFresh(cache, maxAge = DEFAULT_TTL) {
    if (!cache?.updatedAt) return false;
    return Date.now() - cache.updatedAt < maxAge;
}

/** 캐시가 신선하면 캐시 반환, 아니면 API 호출 후 저장 */
export async function ensureMyTeams(userId, { ttl = DEFAULT_TTL } = {}) {
    const cached = loadMyTeams(userId);
    if (isFresh(cached, ttl)) return cached.teams;

    const { data } = await axios.get(`/team-members/my-teams`);
    saveMyTeams(userId, data);
    return data;
}

/** 조인/취소/탈퇴 등 액션 후 로컬 캐시를 즉시 반영 */
export function upsertTeamState(userId, teamId, nextState /* 'JOINED'|'PENDING'|'NONE' */) {
    const cached = loadMyTeams(userId) || { updatedAt: 0, teams: [] };
    const idx = cached.teams.findIndex(t => t.teamId === teamId);
    if (nextState === 'NONE') {
        // 목록에서 제거
        if (idx >= 0) cached.teams.splice(idx, 1);
    } else if (idx >= 0) {
        cached.teams[idx] = { ...cached.teams[idx], status: nextState };
    } else {
        cached.teams.push({ teamId, status: nextState });
    }
    saveMyTeams(userId, cached.teams);
}

/** 여러 탭 동기화가 필요하면 storage 이벤트 리스너를 사용하세요. */
