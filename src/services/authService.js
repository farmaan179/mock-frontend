import api, { API_BASE_URL } from './api';

export const signupUser = async (payload) => {
  const { data } = await api.post('/auth/signup', payload);
  return data;
};

export const registerUser = async (payload) => {
  const { data } = await api.post('/auth/register', payload);
  return data;
};

export const loginUser = async (payload) => {
  const { data } = await api.post('/auth/login', payload);
  return data;
};

export const forgotPassword = async (payload) => {
  const { data } = await api.post('/auth/forgot-password', payload);
  return data;
};

export const resetPassword = async (token, payload) => {
  const { data } = await api.post(`/auth/reset-password/${token}`, payload);
  return data;
};

export const fetchCurrentUser = async () => {
  const { data } = await api.get('/auth/me');
  return data;
};

export const getGoogleAuthUrl = () => {
  const cleanApi = API_BASE_URL.replace(/\/+$/, '');
  const baseOrigin = cleanApi.endsWith('/api')
    ? cleanApi.slice(0, -4)
    : cleanApi.replace(/\/api$/, '');
  return `${baseOrigin}/api/auth/google`;
};

export const saveAuthSession = (sessionData, maybeUser) => {
  // Support both saveAuthSession({ accessToken, refreshToken, user }) and saveAuthSession(token, user)
  if (typeof sessionData === 'string') {
    if (sessionData) {
      localStorage.setItem('accessToken', sessionData);
      localStorage.setItem('token', sessionData);
    }
    if (maybeUser) {
      localStorage.setItem('user', JSON.stringify(maybeUser));
    }
    return;
  }

  const { accessToken, refreshToken, token, user } = sessionData || {};
  const finalAccess = accessToken || token;

  if (finalAccess) {
    localStorage.setItem('accessToken', finalAccess);
    localStorage.setItem('token', finalAccess);
  }
  if (refreshToken) {
    localStorage.setItem('refreshToken', refreshToken);
  }
  if (user) {
    localStorage.setItem('user', JSON.stringify(user));
  }
};

export const clearAuthSession = () => {
  localStorage.removeItem('accessToken');
  localStorage.removeItem('refreshToken');
  localStorage.removeItem('token');
  localStorage.removeItem('user');
};

export const getAccessToken = () =>
  localStorage.getItem('accessToken') || localStorage.getItem('token');

export const getRefreshToken = () => localStorage.getItem('refreshToken');

export const getToken = () => getAccessToken();

export const getCurrentUser = () => {
  try {
    const raw = localStorage.getItem('user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const logoutUser = async () => {
  const refreshToken = getRefreshToken();
  try {
    await api.post('/auth/logout', refreshToken ? { refreshToken } : {});
  } catch {
    // Always clear local session even if server logout call fails
  } finally {
    clearAuthSession();
  }
};
