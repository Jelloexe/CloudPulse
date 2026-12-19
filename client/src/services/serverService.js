import api from './api';

export const serverService = {
  list: (params) => api.get('/servers', { params }).then((r) => r.data),
  get: (id) => api.get(`/servers/${id}`).then((r) => r.data),
  create: (payload) => api.post('/servers', payload).then((r) => r.data),
  update: (id, payload) => api.put(`/servers/${id}`, payload).then((r) => r.data),
  remove: (id) => api.delete(`/servers/${id}`).then((r) => r.data),
};
export default serverService;
