import mongoose from 'mongoose';
import Alert from '../models/Alert.js';
import Server from '../models/Server.js';
import asyncHandler from '../utils/asyncHandler.js';
import { resolveAlert } from '../services/alertService.js';
import { parsePagination, pageMeta, parseTimeRange } from '../utils/query.js';

export const listAlerts = asyncHandler(async (req, res) => {
  const { severity, status, serverId, metricType } = req.query;
  const filter = { owner: req.user._id };
  if (severity) filter.severity = String(severity);
  if (status) filter.status = String(status);
  if (metricType) filter.metricType = String(metricType);
  if (serverId) {
    if (!mongoose.isValidObjectId(serverId)) return res.status(400).json({ success: false, message: 'Invalid serverId' });
    filter.serverId = serverId;
  }
  if (req.query.from || req.query.to) {
    const r = parseTimeRange({ from: req.query.from || '1970-01-01', to: req.query.to });
    if (r.error) return res.status(400).json({ success: false, message: r.error });
    filter.createdAt = { $gte: r.from, $lte: r.to };
  }
  const { page, limit, skip } = parsePagination(req.query, 20, 100);
  const [items, total] = await Promise.all([
    Alert.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).populate('serverId', 'name hostname region environment').lean(),
    Alert.countDocuments(filter),
  ]);
  const data = items.map(({ serverId, ...a }) => ({ ...a, serverId: serverId?._id ?? null, server: serverId || null }));
  res.json({ success: true, data, pagination: pageMeta(total, page, limit) });
});

export const getAlert = asyncHandler(async (req, res) => {
  const alert = await Alert.findOne({ _id: req.params.id, owner: req.user._id }).populate('serverId', 'name hostname region environment').lean();
  if (!alert) return res.status(404).json({ success: false, message: 'Alert not found' });
  const { serverId, ...rest } = alert;
  res.json({ success: true, data: { ...rest, serverId: serverId?._id ?? null, server: serverId || null } });
});

export const resolve = asyncHandler(async (req, res) => {
  const alert = await Alert.findOne({ _id: req.params.id, owner: req.user._id });
  if (!alert) return res.status(404).json({ success: false, message: 'Alert not found' });
  if (alert.status === 'resolved') return res.status(409).json({ success: false, message: 'Alert is already resolved' });
  await resolveAlert(alert, req.user._id);
  res.json({ success: true, data: alert });
});

export { Server };
