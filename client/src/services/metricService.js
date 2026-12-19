import api from './api';

export const metricService = {
  forServer: (serverId, params) => api.get(`/metrics/${serverId}`, { params }).then((r) => r.data),
  latest: (serverId) => api.get(`/metrics/${serverId}/latest`).then((r) => r.data),
  dashboardStats: () => api.get('/dashboard/stats').then((r) => r.data),
  dashboardMetrics: (params) => api.get('/dashboard/metrics', { params }).then((r) => r.data),
  activity: (params) => api.get('/activity', { params }).then((r) => r.data),
};
export default metricService;
