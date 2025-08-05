// src/apis/axiosInstance.js
import axios from "axios";

const META_KEY = "__meta"; // 내부 전달용 키
const REFRESH_URL = "/auth/reissue"; // 리프레시 엔드포인트 (요청하신 경로)

// (선택) CSRF 이중제출 토큰 쿠키 읽기
function getCookie(name) {
  const m = document.cookie.match(new RegExp("(^| )" + name + "=([^;]+)"));
  return m ? decodeURIComponent(m[2]) : null;
}

/* 1. 인스턴스 생성 */
const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://i13a503.p.ssafy.io:3001",
  timeout: 5000,
  withCredentials: true, // ✅ HttpOnly 쿠키 자동 전송(리프레시 용)
});

/* ----- single-flight 리프레시 제어 ----- */
let isRefreshing = false;
let waitQueue = []; // { resolve(token), reject(err) }

function subscribe(cbResolve, cbReject) {
  waitQueue.push({ resolve: cbResolve, reject: cbReject });
}

function publishSuccess(newAccessToken) {
  waitQueue.forEach(({ resolve }) => resolve(newAccessToken));
  waitQueue = [];
}

function publishError(err) {
  waitQueue.forEach(({ reject }) => reject(err));
  waitQueue = [];
}

function isRefreshRequest(config) {
  // 절대/상대경로 모두 대응
  const url = (config?.url || "").toString();
  return url.includes(REFRESH_URL);
}

/* 2. 요청 인터셉터 */
axiosInstance.interceptors.request.use((config) => {
  const token = localStorage.getItem("accessToken");
  const meta = config[META_KEY] || {}; // meta = { authRequired: false? }

  // 2-A. (기본) 토큰 자동 포함
  if (token && meta.authRequired !== false) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }

  // 2-B. FormData면 Content-Type 제거 (axios가 boundary 포함해 재설정)
  if (config.data instanceof FormData) {
    if (config.headers?.["Content-Type"]) {
      delete config.headers["Content-Type"];
      delete config.headers["content-type"];
    }
  }

  return config;
});

/* 3. 응답 인터셉터: 401 만료 → /auth/api 로 자동 리프레시 */
axiosInstance.interceptors.response.use(
  (res) => res,
  async (error) => {
    const { config: originalReq, response } = error;

    // 네트워크 오류 등
    if (!response) throw error;

    // 이미 재시도한 요청은 탈출
    if (originalReq?.__retry) throw error;

    // 401이 아니면 통과
    if (response.status !== 401) throw error;

    // 리프레시 요청 자체가 401이면 더 이상 할 수 없음 → 로그아웃/실패 처리
    if (isRefreshRequest(originalReq)) {
      // 액세스 토큰 제거
      localStorage.removeItem("accessToken");
      throw error; // 상위에서 로그인 페이지 이동 등 처리
    }

    // (선택) 서버가 구체 코드를 내려줄 때 체크
    const serverCode = response.data?.code;
    const expired =
      serverCode === "ACCESS_TOKEN_EXPIRED" ||
      response.headers?.["www-authenticate"]?.includes("invalid_token") ||
      true; // 명시 코드가 없어도 401은 만료로 간주(원한다면 제거)

    if (!expired) throw error;

    // ----- 동시 401 방지: single flight 시작 -----
    if (isRefreshing) {
      // 다른 401이 먼저 리프레시 중이면 큐에 대기
      try {
        const newAT = await new Promise((resolve, reject) => subscribe(resolve, reject));
        // 새 토큰으로 원 요청 재시도
        originalReq.headers = { ...(originalReq.headers || {}), Authorization: `Bearer ${newAT}` };
        originalReq.__retry = true;
        return axiosInstance(originalReq);
      } catch (e) {
        throw e;
      }
    }

    isRefreshing = true;
    try {
      // 리프레시 호출 (쿠키 자동 전송, AT 불필요)
      const csrf = getCookie("csrf");
      const refreshResp = await axiosInstance.request({
        method: "POST",
        url: REFRESH_URL,
        // RT는 HttpOnly 쿠키로 자동 전송됨. AT는 보내지 않도록 meta로 차단
        [META_KEY]: { authRequired: false },
        headers: csrf ? { "X-CSRF-Token": csrf } : {},
      });

      const newAccessToken = refreshResp.data?.accessToken;
      if (!newAccessToken) {
        throw new Error("No accessToken in refresh response");
      }

      // 새 AT 저장
      localStorage.setItem("accessToken", newAccessToken);

      // 대기중인 요청들에 새 토큰 전달
      publishSuccess(newAccessToken);

      // 원 요청 재시도
      originalReq.headers = {
        ...(originalReq.headers || {}),
        Authorization: `Bearer ${newAccessToken}`,
      };
      originalReq.__retry = true;
      return axiosInstance(originalReq);
    } catch (refreshErr) {
      publishError(refreshErr);
      localStorage.removeItem("accessToken"); // 실패 시 AT 제거
      throw refreshErr;
    } finally {
      isRefreshing = false;
    }
  }
);

/* 4. 래퍼 함수: axios({...}) 형태에서도 meta 전달 */
const customAxios = (config) => {
  const { meta, ...rest } = config || {};
  return axiosInstance({
    ...rest,
    [META_KEY]: meta, // meta 정보는 별도 키에 보관
  });
};

/* 5. axios.get / post 등 메서드도 그대로 노출 */
Object.assign(customAxios, axiosInstance);

export default customAxios;
