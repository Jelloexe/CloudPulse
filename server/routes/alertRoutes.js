import { Router } from 'express';
import { listAlerts, getAlert, resolve } from '../controllers/alertController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validateObjectId } from '../middleware/validateMiddleware.js';

const r = Router();
r.use(protect);
r.get('/', listAlerts);
r.get('/:id', validateObjectId('id'), getAlert);
r.patch('/:id/resolve', validateObjectId('id'), resolve);
export default r;
