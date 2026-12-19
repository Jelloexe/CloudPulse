import axios from 'axios';

export const TOKEN_KEY = 'cloudpulse_token';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (error) => {
    const url = error.config?.url || '';
    if (error.response?.status === 401 && !url.includes('/auth/login') && !url.includes('/auth/register')) {
      localStorage.removeItem(TOKEN_KEY);
      window.dispatchEvent(new Event('auth:expired'));
    }
    return Promise.reject(error);
  }
);

export function getErrorMessage(error, fallback = 'Something went wrong') {
  if (error?.response?.data) {
    const { message, errors } = error.response.data;
    if (Array.isArray(errors) && errors.length) return errors.join('. ');
    if (message) return message;
  }
  if (error?.code === 'ERR_NETWORK' || error?.message === 'Network Error') return 'Cannot reach the CloudPulse API. Is the backend running?';
  if (error?.code === 'ECONNABORTED') return 'Request timed out';
  return error?.message || fallback;
}

export default api;
