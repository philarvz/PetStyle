import axios from 'axios';

declare global {
  interface Window {
    __PETSTYLE_ENV__?: { API_URL?: string };
  }
}

// Base URL por ambiente, resuelta en este orden:
//   1) window.__PETSTYLE_ENV__.API_URL → inyectada por el entrypoint del
//      nginx del contenedor en runtime (vía envsubst sobre env.js.template).
//      Permite cambiar la URL sin reconstruir la imagen.
//   2) VITE_API_URL  → compile-time, útil para builds locales/offline.
//   3) "/api"        → fallback relativo (dev server de Vite con proxy, o
//      nginx del host sirviendo SPA y API bajo el mismo origen).
const API_URL =
  (typeof window !== 'undefined' && window.__PETSTYLE_ENV__?.API_URL) ||
  import.meta.env.VITE_API_URL ||
  '/api';

export const api = axios.create({
  baseURL: API_URL,
  withCredentials: false,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('petstyle.token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('petstyle.token');
      if (!window.location.pathname.startsWith('/login')) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  },
);
