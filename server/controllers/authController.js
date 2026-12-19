import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import asyncHandler from '../utils/asyncHandler.js';
import { signToken } from '../middleware/authMiddleware.js';
import { logActivity } from '../services/activityService.js';

const authResponse = (user) => ({ success: true, token: signToken(user._id), user: user.toJSON() });

export const register = asyncHandler(async (req, res) => {
  const { name, password } = req.body;
  const email = req.body.email.trim().toLowerCase();
  if (await User.findOne({ email })) return res.status(409).json({ success: false, message: 'An account with this email already exists' });
  const passwordHash = await bcrypt.hash(password, 12);
  let user;
  try {
    user = await User.create({ name: name.trim(), email, passwordHash });
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ success: false, message: 'An account with this email already exists' });
    throw err;
  }
  await logActivity({ userId: user._id, action: 'user_registered', resourceType: 'user', resourceId: user._id, description: `${user.name} registered an account` });
  res.status(201).json(authResponse(user));
});

export const login = asyncHandler(async (req, res) => {
  const email = req.body.email.trim().toLowerCase();
  const user = await User.findOne({ email }).select('+passwordHash');
  const ok = user && (await bcrypt.compare(req.body.password, user.passwordHash));
  if (!ok) return res.status(401).json({ success: false, message: 'Invalid email or password' });
  await logActivity({ userId: user._id, action: 'user_login', resourceType: 'user', resourceId: user._id, description: `${user.name} logged in` });
  res.json(authResponse(user));
});

export const me = asyncHandler(async (req, res) => res.json({ success: true, user: req.user.toJSON() }));

export const updateProfile = asyncHandler(async (req, res) => {
  const { name, preferences } = req.body;
  if (name !== undefined) req.user.name = name.trim();
  if (preferences) {
    for (const k of ['refreshInterval', 'compactTables', 'defaultTimeRange']) {
      if (preferences[k] !== undefined) req.user.preferences[k] = preferences[k];
    }
  }
  await req.user.save();
  await logActivity({ userId: req.user._id, action: 'profile_updated', resourceType: 'user', resourceId: req.user._id, description: 'Profile or preferences updated' });
  res.json({ success: true, user: req.user.toJSON() });
});

export const changePassword = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('+passwordHash');
  if (!(await bcrypt.compare(req.body.currentPassword, user.passwordHash))) {
    return res.status(400).json({ success: false, message: 'Current password is incorrect' });
  }
  user.passwordHash = await bcrypt.hash(req.body.newPassword, 12);
  await user.save();
  await logActivity({ userId: user._id, action: 'password_changed', resourceType: 'user', resourceId: user._id, description: 'Password changed' });
  res.json({ success: true, message: 'Password updated' });
});
