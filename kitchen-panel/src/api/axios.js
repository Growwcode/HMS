import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('kitchen_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('kitchen_token');
      localStorage.removeItem('kitchen_user');
    }
    if (err.response?.data?.code === 'SUBSCRIPTION_INACTIVE') {
      window.dispatchEvent(
        new CustomEvent('subscription-blocked', { detail: err.response.data })
      );
    }
    return Promise.reject(err);
  }
);

export default api;
