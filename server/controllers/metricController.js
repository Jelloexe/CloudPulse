import Metric from '../models/Metric.js';
import asyncHandler from '../utils/asyncHandler.js';
import { findOwned } from './serverController.js';
import { parsePagination, pageMeta, parseTimeRange } from '../utils/query.js';

export const getMetrics = asyncHandler(async (req, res) => {
  const server = await findOwned(req.params.serverId, req.user._id);
  if (!server) return res.status(404).json({ success: false, message: 'Server not found' });
  const range = parseTimeRange(req.query);
  if (range.error) return res.status(400).json({ success: false, message: range.error });
  const { page, limit } = parsePagination(req.query, 200, 1000);
  const match = { serverId: server._id, timestamp: { $gte: range.from, $lte: range.to } };
  const [total, newestFirst, [summary]] = await Promise.all([
    Metric.countDocuments(match),
    Metric.find(match).sort({ timestamp: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Metric.aggregate([
      { $match: match },
      { $group: {
        _id: null,
        cpuAvg: { $avg: '$cpu' }, cpuMin: { $min: '$cpu' }, cpuMax: { $max: '$cpu' },
        memoryAvg: { $avg: '$memory' }, memoryMin: { $min: '$memory' }, memoryMax: { $max: '$memory' },
        diskAvg: { $avg: '$disk' }, diskMin: { $min: '$disk' }, diskMax: { $max: '$disk' },
        networkInAvg: { $avg: '$networkIn' }, networkInMin: { $min: '$networkIn' }, networkInMax: { $max: '$networkIn' },
        networkOutAvg: { $avg: '$networkOut' }, networkOutMin: { $min: '$networkOut' }, networkOutMax: { $max: '$networkOut' },
      } },
    ]),
  ]);
  const summaryOut = {};
  if (summary) for (const m of ['cpu', 'memory', 'disk', 'networkIn', 'networkOut']) {
    summaryOut[m] = { avg: +summary[`${m}Avg`].toFixed(2), min: summary[`${m}Min`], max: summary[`${m}Max`] };
  }
  res.json({
    success: true, simulated: true,
    data: newestFirst.reverse(), summary: summaryOut,
    range: { from: range.from, to: range.to },
    pagination: pageMeta(total, page, limit),
  });
});

export const getLatestMetric = asyncHandler(async (req, res) => {
  const server = await findOwned(req.params.serverId, req.user._id);
  if (!server) return res.status(404).json({ success: false, message: 'Server not found' });
  const metric = await Metric.findOne({ serverId: server._id }).sort({ timestamp: -1 }).lean();
  res.json({ success: true, simulated: true, data: metric });
});
