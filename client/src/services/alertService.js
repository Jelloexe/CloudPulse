import api from './api';

export const alertService = {
  list: (params) => api.get('/alerts', { params }).then((r) => r.data),
  get: (id) => api.get(`/alerts/${id}`).then((r) => r.data),
  resolve: (id) => api.patch(`/alerts/${id}/resolve`).then((r) => r.data),
};
export default alertService;
