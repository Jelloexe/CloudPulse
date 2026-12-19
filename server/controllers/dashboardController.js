import mongoose from 'mongoose';
import Server from '../models/Server.js';
import Metric from '../models/Metric.js';
import Alert from '../models/Alert.js';
import ActivityLog from '../models/ActivityLog.js';
import asyncHandler from '../utils/asyncHandler.js';
import { withLatest } from './serverController.js';
import { parseTimeRange } from '../utils/query.js';

const BUCKET_MS = { '15m': 30e3, '1h': 60e3, '6h': 5 * 60e3, '24h': 15 * 60e3, '7d': 3600e3 };

export const getStats = asyncHandler(async (req, res) => {
  const owner = req.user._id;
  const [servers, activeAlerts, criticalAlerts, recentAlerts, recentActivity] = await Promise.all([
    Server.find({ owner }).sort({ name: 1 }),
    Alert.countDocuments({ owner, status: 'active' }),
    Alert.countDocuments({ owner, status: 'active', severity: 'critical' }),
    Alert.find({ owner }).sort({ createdAt: -1 }).limit(5).populate('serverId', 'name').lean(),
    ActivityLog.find({ userId: owner }).sort({ timestamp: -1 }).limit(6).lean(),
  ]);
  const count = (s) => servers.filter((x) => x.status === s).length;
  const total = servers.length;
  const online = count('online'), warning = count('warning'), offline = count('offline');
  const healthScore = total ? Math.round((online * 100 + warning * 60) / total) : null;
  res.json({
    success: true, simulated: true,
    data: {
      totalServers: total, onlineServers: online, warningServers: warning, offlineServers: offline,
      activeAlerts, criticalAlerts, healthScore,
      healthLabel: healthScore === null ? 'No servers' : healthScore >= 90 ? 'Healthy' : healthScore >= 60 ? 'Degraded' : 'Critical',
      servers: await withLatest(servers),
      recentAlerts: recentAlerts.map(({ serverId, ...a }) => ({ ...a, serverId: serverId?._id, server: serverId })),
      recentActivity,
      lastUpdated: new Date(),
    },
  });
});

export const getDashboardMetrics = asyncHandler(async (req, res) => {
  const owner = req.user._id;
  const range = parseTimeRange(req.query);
  if (range.error) return res.status(400).json({ success: false, message: range.error });
  let serverIds;
  if (req.query.serverId) {
    if (!mongoose.isValidObjectId(req.query.serverId)) return res.status(400).json({ success: false, message: 'Invalid serverId' });
    const s = await Server.findOne({ _id: req.query.serverId, owner }).select('_id');
    if (!s) return res.status(404).json({ success: false, message: 'Server not found' });
    serverIds = [s._id];
  } else {
    serverIds = (await Server.find({ owner }).select('_id')).map((s) => s._id);
  }
  const bucket = BUCKET_MS[req.query.range] ?? Math.max(30e3, Math.ceil((range.to - range.from) / 120));
  const series = serverIds.length ? await Metric.aggregate([
    { $match: { serverId: { $in: serverIds }, timestamp: { $gte: range.from, $lte: range.to } } },
    // Average per server per bucket first, so network totals sum across servers correctly
    { $group: {
      _id: { b: { $subtract: [{ $toLong: '$timestamp' }, { $mod: [{ $toLong: '$timestamp' }, bucket] }] }, s: '$serverId' },
      cpu: { $avg: '$cpu' }, memory: { $avg: '$memory' }, disk: { $avg: '$disk' }, networkIn: { $avg: '$networkIn' }, networkOut: { $avg: '$networkOut' },
    } },
    { $group: {
      _id: '$_id.b',
      cpu: { $avg: '$cpu' }, memory: { $avg: '$memory' }, disk: { $avg: '$disk' },
      networkIn: { $sum: '$networkIn' }, networkOut: { $sum: '$networkOut' },
    } },
    { $sort: { _id: 1 } },
  ]) : [];
  const r = (n) => Math.round(n * 100) / 100;
  res.json({
    success: true, simulated: true,
    data: series.map((p) => ({ timestamp: new Date(p._id), cpu: r(p.cpu), memory: r(p.memory), disk: r(p.disk), networkIn: r(p.networkIn), networkOut: r(p.networkOut) })),
    range: { from: range.from, to: range.to }, bucketMs: bucket, lastUpdated: new Date(),
  });
});
