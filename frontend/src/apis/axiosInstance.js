// src/apis/axiosInstance.js
import axios from "axios";

const META_KEY = "__meta";               // 내부 전달용 키

/* 1. 인스턴스 생성 */
const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://i13a503.p.ssafy.io:3001",
  timeout: 5000,
});

/* 2. 요청 인터셉터 */
axiosInstance.interceptors.request.use((config) => {
  const token = localStorage.getItem("accessToken");
  const meta = config[META_KEY] || {};          // meta = { authRequired: false? }

  /* 2-A. 토큰 자동 포함 */
  if (token && meta.authRequired !== false) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }

  /* 2-B. FormData일 때 Content-Type 제거 → axios가 boundary 포함해 재설정 */
  if (config.data instanceof FormData) {
    if (config.headers?.["Content-Type"]) {
      delete config.headers?.["Content-Type"];
      delete config.headers?.["content-type"];
    }
  }

  return config;
});

/* 3. 래퍼 함수: axios({...}) 형태에서도 meta 전달 */
const customAxios = (config) => {
  const { meta, ...rest } = config;
  return axiosInstance({
    ...rest,
    [META_KEY]: meta,            // meta 정보는 별도 키에 보관
  });
};

/* 4. axios.get / post 등 메서드도 그대로 노출 */
Object.assign(customAxios, axiosInstance);

export default customAxios;

// import axios from 'axios';

// const axiosInstance = axios.create({
//   baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api',
//   timeout: 5000,
//   headers: {
//     'Content-Type': 'application/json',
//   },
// });

// axiosInstance.interceptors.request.use((config) => {
//   const token = localStorage.getItem('accessToken');

//   // 기본은 토큰 포함, meta.authRequired === false 면 제외
//   if (token && config?.meta?.authRequired !== false) {
//     config.headers.Authorization = `Bearer ${token}`;
//   }

//   return config;
// });

// export default axiosInstance;




/* 

사용 방법

import axios from '../apis/axiosInstance';

// [기본] 인증이 필요한 API (토큰 자동 포함)
axios.get('/user/profile');

// [예외] 인증이 필요 없는 공개 API
axios.get('/public/posts', {
  meta: { authRequired: false }
});

// POST 요청 예시
axios.post('/user/update', { name: '홍길동' });

// 비로그인 상태에서도 사용 가능한 요청
axios.post('/auth/login', { id: 'abc', pw: '1234' }, {
  meta: { authRequired: false }
});
*/