import { Router } from 'express';
import { listActivity } from '../controllers/activityController.js';
import { protect } from '../middleware/authMiddleware.js';

const r = Router();
r.get('/', protect, listActivity);
export default r;
