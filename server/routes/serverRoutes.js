import { Router } from 'express';
import { listServers, createServer, getServer, updateServer, deleteServer } from '../controllers/serverController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate, validateObjectId, serverRules } from '../middleware/validateMiddleware.js';

const r = Router();
r.use(protect);
r.route('/').get(listServers).post(validate(serverRules(false)), createServer);
r.route('/:id').all(validateObjectId('id')).get(getServer).put(validate(serverRules(true)), updateServer).delete(deleteServer);
export default r;
