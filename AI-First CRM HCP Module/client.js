import axios from 'axios';

const BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000';

const api = axios.create({
  baseURL: `${BASE_URL}/api/v1`,
  headers: { 'Content-Type': 'application/json' },
  timeout: 60000, // 60s — agent calls can take time with LLM round-trips
});

export const hcpApi = {
  list:   ()       => api.get('/hcps/'),
  get:    (id)     => api.get(`/hcps/${id}`),
  create: (data)   => api.post('/hcps/', data),
  delete: (id)     => api.delete(`/hcps/${id}`),
};

export const interactionApi = {
  list:   (hcpId)        => api.get('/interactions/', { params: hcpId ? { hcp_id: hcpId } : {} }),
  get:    (id)           => api.get(`/interactions/${id}`),
  create: (data)         => api.post('/interactions/', data),
  update: (id, data)     => api.patch(`/interactions/${id}`, data),
  delete: (id)           => api.delete(`/interactions/${id}`),
};

export const chatApi = {
  send: (message, history, hcpId) =>
    api.post('/chat/', {
      message,
      conversation_history: history,
      hcp_id: hcpId ?? null,
    }),
};

export default api;
