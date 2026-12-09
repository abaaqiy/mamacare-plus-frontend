import axios from 'axios';

const axiosClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 60000, // 60s — allows Render free tier to wake up
});

// 1. Attach JWT token to every request
axiosClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('mamacare_token');
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// 2. Intercept 401 → auto-logout
axiosClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('mamacare_token');
      localStorage.removeItem('mamacare_user');

      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// 3. Warm up the Render backend on app load (fire-and-forget).
// Eliminates the "first click fails after Render cold start" symptom.
// Silently ignores failures — this is best-effort.
if (typeof window !== 'undefined') {
  axiosClient.get('/health').catch(() => {
    /* intentional no-op */
  });
}

export default axiosClient;