const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const TOKEN_KEY = 'eduprep_token';

export async function apiRequest(path, { method = 'GET', body, token } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const activeToken = token || localStorage.getItem(TOKEN_KEY);
  if (activeToken) headers.Authorization = `Bearer ${activeToken}`;

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.ok === false) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  me: (token) => apiRequest('/auth/me', { token }),
  login: async (body) => {
    const data = await apiRequest('/auth/login', { method: 'POST', body });
    if (data.token) localStorage.setItem(TOKEN_KEY, data.token);
    return data;
  },
  register: async (body) => {
    const data = await apiRequest('/auth/register', { method: 'POST', body });
    if (data.token) localStorage.setItem(TOKEN_KEY, data.token);
    return data;
  },
  logout: async () => {
    localStorage.removeItem(TOKEN_KEY);
  },
  getSubjects: (className, token) =>
    apiRequest(`/questions/subjects?class=${encodeURIComponent(className)}`, { token }),
  getQuestions: (className, subjectName, token) =>
    apiRequest(
      `/questions?class=${encodeURIComponent(className)}&subject=${encodeURIComponent(subjectName)}`,
      { token }
    ),
  createQuestion: (body, token) =>
    apiRequest('/questions', { method: 'POST', body, token }),
  updateQuestion: (id, body, token) =>
    apiRequest(`/questions/${id}`, { method: 'PUT', body, token }),
  deleteQuestion: (id, token) =>
    apiRequest(`/questions/${id}`, { method: 'DELETE', token }),
  submitAttempt: (body, token) =>
    apiRequest('/attempts', { method: 'POST', body, token }),
  getAttempts: (token) => apiRequest('/attempts', { token }),
  updateAttemptNote: (id, note, token) =>
    apiRequest(`/attempts/${id}`, {
      method: 'PUT',
      body: { studentNote: note },
      token,
    }),
  deleteAttempt: (id, token) =>
    apiRequest(`/attempts/${id}`, { method: 'DELETE', token }),
};