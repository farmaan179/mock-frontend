import api from './api';

const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export const getTests = async (filters = {}) => {
  const params = {};
  if (filters.category && filters.category !== 'All') {
    params.category = filters.category;
  }
  if (filters.subject && filters.subject !== 'All') {
    params.subject = filters.subject;
  }
  if (filters.chapter && filters.chapter !== 'All') {
    params.chapter = filters.chapter;
  }

  try {
    const { data } = await api.get('/test', { params });
    return data;
  } catch (error) {
    if (error.response?.status === 404) {
      const { data } = await api.get('/tests', { params });
      return data;
    }
    throw error;
  }
};

export const getInProgressTest = async () => {
  const { data } = await api.get('/test/in-progress');
  return data;
};

export const getTestById = async (testId, mode = 'test', subject = '') => {
  const params = { mode };
  if (subject && subject !== 'All') {
    params.subject = subject;
  }
  const { data } = await api.get(`/test/${testId}`, { params });
  return data;
};

export const saveTestProgress = async ({
  attemptId,
  testId,
  testTitle,
  mode,
  answers,
  markedForReview,
  timeLeft,
  currentQuestionIndex,
}) => {
  const { data } = await api.post('/test/save-progress', {
    attemptId,
    testId,
    testTitle,
    mode,
    answers,
    markedForReview,
    timeLeft,
    currentQuestionIndex,
  });
  return data;
};

export const saveTestProgressKeepalive = (payload) => {
  try {
    const token =
      localStorage.getItem('accessToken') || localStorage.getItem('token');
    const headers = {
      'Content-Type': 'application/json',
    };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    fetch(`${API_BASE_URL}/test/save-progress`, {
      method: 'POST',
      headers,
      credentials: 'include',
      body: JSON.stringify(payload),
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Ignore keepalive errors on page unload
  }
};

export const submitTestAttempt = async ({
  attemptId,
  testId,
  testTitle,
  mode,
  answers,
  markedForReview,
  timeLeft,
  currentQuestionIndex,
}) => {
  const { data } = await api.post('/test/submit', {
    attemptId,
    testId,
    testTitle,
    mode,
    answers,
    markedForReview,
    timeLeft,
    currentQuestionIndex,
  });
  return data;
};

export const getTestResult = async (attemptId) => {
  const { data } = await api.get(`/test/result/${attemptId}`);
  return data;
};

export const getAttemptHistory = async () => {
  try {
    const { data } = await api.get('/test/history');
    return data;
  } catch (error) {
    if (error.response?.status === 404) {
      const { data } = await api.get('/test/attempts');
      return data;
    }
    throw error;
  }
};

export const createCustomTest = async (payload) => {
  const { data } = await api.post('/test/custom', payload);
  return data;
};

