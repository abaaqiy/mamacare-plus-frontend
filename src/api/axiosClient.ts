import axios from 'axios';

const axiosClient = axios.create({
  // Points to the backend team's local server
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1',
  headers: {
    'Content-Type': 'application/json',
  },
});

// 1. Attach the JWT token to every request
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

// 2. Intercept 401 Unauthorized errors to auto-logout
axiosClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      // Clear expired session
      localStorage.removeItem('mamacare_token');
      localStorage.removeItem('mamacare_user');
      
      // Redirect to login if not already there
      if (window.location.pathname !== '/login') {
        window.location.href = '/login'; 
      }
    }
    return Promise.reject(error);
  }
);

export default axiosClient;