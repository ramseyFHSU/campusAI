import axios from 'axios';

// Development talks to the local API. A production build without
// VITE_API_URL calls /api on its own origin (API and app deployed together).
const baseURL = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:5000/api' : '/api');

const api = axios.create({ baseURL, timeout: 30000 });

export const TOKEN_KEY = 'token';
export const AUTH_EXPIRED_EVENT = 'campusai:auth-expired';

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    // A 401 on a request that carried a token means the session is no longer
    // valid (expired, password changed, account removed). Clear it and tell
    // the app so the UI signs out instead of pretending to be signed in.
    const sentToken = Boolean(error.config?.headers?.Authorization);
    if (error.response?.status === 401 && sentToken) {
      localStorage.removeItem(TOKEN_KEY);
      window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));
    }
    return Promise.reject(error);
  },
);

/** Origin that serves /uploads (the API host). */
export const apiBase = baseURL.replace(/\/api\/?$/, '');
export default api;
