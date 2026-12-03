import axios from 'axios';

export const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 45000,
});

const clearStoredAuth = () => {
  localStorage.removeItem('accessToken');
  localStorage.removeItem('refreshToken');
  localStorage.removeItem('token');
  localStorage.removeItem('user');
};

const isAuthRoutePath = (pathname = '') =>
  pathname.startsWith('/login') ||
  pathname.startsWith('/signup') ||
  pathname.startsWith('/forgot-password') ||
  pathname.startsWith('/reset-password') ||
  pathname.startsWith('/oauth-success');

let refreshPromise = null;

const refreshAccessToken = async () => {
  const storedRefreshToken = localStorage.getItem('refreshToken');
  const { data } = await axios.post(
    `${API_BASE_URL}/auth/refresh`,
    storedRefreshToken ? { refreshToken: storedRefreshToken } : {},
    {
      withCredentials: true,
      headers: { 'Content-Type': 'application/json' },
      timeout: 45000,
    }
  );

  const nextAccessToken = data?.accessToken || data?.token;
  const nextRefreshToken = data?.refreshToken;

  if (!nextAccessToken) {
    throw new Error('Refresh endpoint did not return an accessToken');
  }

  localStorage.setItem('accessToken', nextAccessToken);
  localStorage.setItem('token', nextAccessToken);
  if (nextRefreshToken) {
    localStorage.setItem('refreshToken', nextRefreshToken);
  }
  if (data?.user) {
    localStorage.setItem('user', JSON.stringify(data.user));
  }

  return nextAccessToken;
};

api.interceptors.request.use(
  (config) => {
    const accessToken =
      localStorage.getItem('accessToken') || localStorage.getItem('token');
    if (accessToken) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const status = error.response?.status;
    const requestUrl = originalRequest?.url || '';

    const skipRefreshEndpoints = [
      '/auth/login',
      '/auth/signup',
      '/auth/register',
      '/auth/refresh',
      '/auth/forgot-password',
      '/auth/reset-password',
    ];
    const shouldSkipRefresh = skipRefreshEndpoints.some((ep) =>
      requestUrl.includes(ep)
    );

    if (
      status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !shouldSkipRefresh
    ) {
      originalRequest._retry = true;

      try {
        if (!refreshPromise) {
          refreshPromise = refreshAccessToken().finally(() => {
            refreshPromise = null;
          });
        }

        const freshAccessToken = await refreshPromise;
        originalRequest.headers = originalRequest.headers || {};
        originalRequest.headers.Authorization = `Bearer ${freshAccessToken}`;
        return api(originalRequest);
      } catch (refreshError) {
        clearStoredAuth();
        if (!isAuthRoutePath(window.location.pathname)) {
          window.location.href = '/login';
        }
        return Promise.reject(refreshError);
      }
    }

    if (status === 401 && !shouldSkipRefresh) {
      clearStoredAuth();
      if (!isAuthRoutePath(window.location.pathname)) {
        window.location.href = '/login';
      }
    }

    return Promise.reject(error);
  }
);

export const getApiErrorMessage = (
  error,
  fallback = 'Something went wrong. Please try again.'
) => {
  if (!error) return fallback;
  if (error.response?.data?.message) return error.response.data.message;
  if (error.response?.data?.error) return error.response.data.error;
  if (error.code === 'ECONNABORTED' || String(error.message || '').includes('timeout')) {
    return 'Request timed out. If the backend server is waking up, please wait a few seconds and try again.';
  }
  if (error.code === 'ERR_NETWORK' || error.message === 'Network Error') {
    return `Cannot connect to backend server (${API_BASE_URL}). Please ensure the server is running.`;
  }
  return error.message || fallback;
};

export default api;
