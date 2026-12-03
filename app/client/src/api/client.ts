import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';

declare global {
  interface Window {
    __PETSTYLE_ENV__?: { API_URL?: string };
  }
}

const API_URL =
  (typeof window !== 'undefined' && window.__PETSTYLE_ENV__?.API_URL) ||
  import.meta.env.VITE_API_URL ||
  '/api';

export const api = axios.create({
  baseURL: API_URL,
  withCredentials: false,
});

export const SESSION_EXPIRED_EVENT = 'petstyle:session-expired';

type AuthedRequestConfig = InternalAxiosRequestConfig & { __hadToken?: boolean };

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('petstyle.token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
    (config as AuthedRequestConfig).__hadToken = true;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    const hadToken = (error.config as AuthedRequestConfig | undefined)?.__hadToken;
    if (error.response?.status === 401 && hadToken) {
      localStorage.removeItem('petstyle.token');
      window.dispatchEvent(new CustomEvent(SESSION_EXPIRED_EVENT));
    }
    return Promise.reject(error);
  },
);
