import ActivityLog from '../models/ActivityLog.js';
import asyncHandler from '../utils/asyncHandler.js';
import { parsePagination, pageMeta, parseTimeRange } from '../utils/query.js';

export const listActivity = asyncHandler(async (req, res) => {
  const filter = { userId: req.user._id };
  if (req.query.action) filter.action = String(req.query.action);
  if (req.query.resourceType) filter.resourceType = String(req.query.resourceType);
  if (req.query.from || req.query.to) {
    const r = parseTimeRange({ from: req.query.from || '1970-01-01', to: req.query.to });
    if (r.error) return res.status(400).json({ success: false, message: r.error });
    filter.timestamp = { $gte: r.from, $lte: r.to };
  }
  const { page, limit, skip } = parsePagination(req.query, 25, 100);
  const [data, total] = await Promise.all([
    ActivityLog.find(filter).sort({ timestamp: -1 }).skip(skip).limit(limit).populate('userId', 'name email').lean(),
    ActivityLog.countDocuments(filter),
  ]);
  res.json({ success: true, data: data.map(({ userId, ...l }) => ({ ...l, user: userId ? { _id: userId._id, name: userId.name, email: userId.email } : null })), pagination: pageMeta(total, page, limit) });
});
