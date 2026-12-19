import { Router } from 'express';
import { register, login, me, updateProfile, changePassword } from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate, registerRules, loginRules, profileRules, passwordRules } from '../middleware/validateMiddleware.js';

const r = Router();
r.post('/register', validate(registerRules), register);
r.post('/login', validate(loginRules), login);
r.get('/me', protect, me);
r.put('/profile', protect, validate(profileRules), updateProfile);
r.put('/change-password', protect, validate(passwordRules), changePassword);
export default r;
