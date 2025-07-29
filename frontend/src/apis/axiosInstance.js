import axios from 'axios';

const META_KEY = '__meta'; // 내부에서 meta 정보 식별용 키

// 1. 기본 인스턴스 생성
const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/',
  timeout: 5000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// 2. 요청 인터셉터: 토큰 자동 포함 처리
axiosInstance.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken');
  const meta = config[META_KEY] || {}; // meta 정보는 커스텀 키에 저장

  if (token && meta.authRequired !== false) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

// 3. 래퍼 함수: axios({...}) 방식에서도 meta 처리되도록
const customAxios = (config) => {
  const { meta, ...rest } = config;
  return axiosInstance({
    ...rest,
    [META_KEY]: meta, // 메타 정보는 별도 키에 저장
  });
};

// 4. get/post 등 기본 메서드도 그대로 사용 가능하게 전달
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