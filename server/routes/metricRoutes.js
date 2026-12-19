import { Router } from 'express';
import { getMetrics, getLatestMetric } from '../controllers/metricController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validateObjectId } from '../middleware/validateMiddleware.js';

const r = Router();
r.use(protect);
r.get('/:serverId/latest', validateObjectId('serverId'), getLatestMetric);
r.get('/:serverId', validateObjectId('serverId'), getMetrics);
export default r;
