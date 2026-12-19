import { Router } from 'express';
import { getStats, getDashboardMetrics } from '../controllers/dashboardController.js';
import { protect } from '../middleware/authMiddleware.js';

const r = Router();
r.use(protect);
r.get('/stats', getStats);
r.get('/metrics', getDashboardMetrics);
export default r;
