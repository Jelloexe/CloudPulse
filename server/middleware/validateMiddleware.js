import mongoose from 'mongoose';

/** validate(fn): fn(body) returns an array of error strings (empty if valid). */
export const validate = (fn) => (req, res, next) => {
  const errors = fn(req.body || {});
  if (errors.length) return res.status(400).json({ success: false, message: 'Validation failed', errors });
  next();
};

export const validateObjectId = (...params) => (req, res, next) => {
  for (const p of params) {
    if (!mongoose.isValidObjectId(req.params[p])) return res.status(400).json({ success: false, message: `Invalid ${p}` });
  }
  next();
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const isStr = (v) => typeof v === 'string';

export const registerRules = (b) => {
  const e = [];
  if (!isStr(b.name) || b.name.trim().length < 2) e.push('Name must be at least 2 characters');
  if (!isStr(b.email) || !EMAIL.test(b.email.trim())) e.push('A valid email is required');
  if (!isStr(b.password) || b.password.length < 8) e.push('Password must be at least 8 characters');
  return e;
};

export const loginRules = (b) => {
  const e = [];
  if (!isStr(b.email) || !EMAIL.test(b.email.trim())) e.push('A valid email is required');
  if (!isStr(b.password) || !b.password) e.push('Password is required');
  return e;
};

export const profileRules = (b) => {
  const e = [];
  if (b.name !== undefined && (!isStr(b.name) || b.name.trim().length < 2)) e.push('Name must be at least 2 characters');
  const p = b.preferences;
  if (p !== undefined) {
    if (typeof p !== 'object' || p === null) e.push('preferences must be an object');
    else {
      if (p.refreshInterval !== undefined && !(Number.isInteger(p.refreshInterval) && p.refreshInterval >= 5 && p.refreshInterval <= 300)) e.push('refreshInterval must be an integer between 5 and 300 seconds');
      if (p.defaultTimeRange !== undefined && !['1h', '6h', '24h', '7d'].includes(p.defaultTimeRange)) e.push('defaultTimeRange is invalid');
      if (p.compactTables !== undefined && typeof p.compactTables !== 'boolean') e.push('compactTables must be boolean');
    }
  }
  return e;
};

export const passwordRules = (b) => {
  const e = [];
  if (!isStr(b.currentPassword) || !b.currentPassword) e.push('Current password is required');
  if (!isStr(b.newPassword) || b.newPassword.length < 8) e.push('New password must be at least 8 characters');
  return e;
};

const ENVS = ['Development', 'Staging', 'Production'];
export const serverRules = (partial = false) => (b) => {
  const e = [];
  const req = (k, label) => {
    if (b[k] === undefined) { if (!partial) e.push(`${label} is required`); return false; }
    if (!isStr(b[k]) || !b[k].trim()) { e.push(`${label} is required`); return false; }
    return true;
  };
  if (req('name', 'Server name') && b.name.length > 80) e.push('Server name is too long');
  if (req('hostname', 'Hostname') && !/^[a-zA-Z0-9]([a-zA-Z0-9.\-_]*[a-zA-Z0-9])?$/.test(b.hostname.trim())) e.push('Hostname contains invalid characters');
  req('region', 'Region');
  if (b.environment !== undefined && !ENVS.includes(b.environment)) e.push('Environment must be Development, Staging or Production');
  if (b.description !== undefined && (!isStr(b.description) || b.description.length > 500)) e.push('Description must be under 500 characters');
  if (b.thresholds !== undefined) {
    if (typeof b.thresholds !== 'object' || b.thresholds === null) e.push('thresholds must be an object');
    else for (const k of ['cpu', 'memory', 'disk', 'network']) {
      const v = b.thresholds[k];
      if (v === undefined) continue;
      const max = k === 'network' ? Infinity : 100;
      if (typeof v !== 'number' || Number.isNaN(v) || v < 1 || v > max) e.push(`${k} threshold must be a number between 1 and ${k === 'network' ? 'a positive limit' : 100}`);
    }
  }
  return e;
};
