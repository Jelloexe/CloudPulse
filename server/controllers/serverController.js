import Server from '../models/Server.js';
import Metric from '../models/Metric.js';
import Alert from '../models/Alert.js';
import asyncHandler from '../utils/asyncHandler.js';
import { logActivity } from '../services/activityService.js';
import { parsePagination, pageMeta, escapeRegex } from '../utils/query.js';

const pick = (b) => {
  const out = {};
  for (const k of ['name', 'hostname', 'region', 'environment', 'description']) if (b[k] !== undefined) out[k] = typeof b[k] === 'string' ? b[k].trim() : b[k];
  return out;
};

// Always scoped by owner: other users' servers behave as "not found".
export const findOwned = (id, ownerId) => Server.findOne({ _id: id, owner: ownerId });

const withLatest = async (servers) => {
  const ids = servers.map((s) => s._id);
  const latest = await Metric.aggregate([
    { $match: { serverId: { $in: ids } } },
    { $sort: { timestamp: -1 } },
    { $group: { _id: '$serverId', metric: { $first: '$$ROOT' } } },
  ]);
  const map = new Map(latest.map((l) => [String(l._id), l.metric]));
  return servers.map((s) => ({ ...(s.toObject ? s.toObject() : s), latestMetric: map.get(String(s._id)) || null }));
};
export { withLatest };

export const listServers = asyncHandler(async (req, res) => {
  const { search, region, environment, status } = req.query;
  const filter = { owner: req.user._id };
  if (search) { const r = new RegExp(escapeRegex(String(search)), 'i'); filter.$or = [{ name: r }, { hostname: r }]; }
  if (region) filter.region = String(region);
  if (environment) filter.environment = String(environment);
  if (status) filter.status = String(status);
  const { page, limit, skip } = parsePagination(req.query, 50, 200);
  const [items, total, regions] = await Promise.all([
    Server.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Server.countDocuments(filter),
    Server.distinct('region', { owner: req.user._id }),
  ]);
  res.json({ success: true, data: await withLatest(items), regions: regions.sort(), pagination: pageMeta(total, page, limit) });
});

export const createServer = asyncHandler(async (req, res) => {
  const server = await Server.create({ ...pick(req.body), thresholds: req.body.thresholds, owner: req.user._id });
  await logActivity({ userId: req.user._id, action: 'server_created', resourceType: 'server', resourceId: server._id, description: `Created server "${server.name}" (${server.region}, ${server.environment})` });
  res.status(201).json({ success: true, data: server });
});

export const getServer = asyncHandler(async (req, res) => {
  const server = await findOwned(req.params.id, req.user._id);
  if (!server) return res.status(404).json({ success: false, message: 'Server not found' });
  const [data] = await withLatest([server]);
  res.json({ success: true, data });
});

export const updateServer = asyncHandler(async (req, res) => {
  const server = await findOwned(req.params.id, req.user._id);
  if (!server) return res.status(404).json({ success: false, message: 'Server not found' });
  Object.assign(server, pick(req.body));
  if (req.body.thresholds) for (const k of ['cpu', 'memory', 'disk', 'network']) if (req.body.thresholds[k] !== undefined) server.thresholds[k] = req.body.thresholds[k];
  await server.save();
  await logActivity({ userId: req.user._id, action: 'server_updated', resourceType: 'server', resourceId: server._id, description: `Updated server "${server.name}"` });
  res.json({ success: true, data: server });
});

export const deleteServer = asyncHandler(async (req, res) => {
  const server = await findOwned(req.params.id, req.user._id);
  if (!server) return res.status(404).json({ success: false, message: 'Server not found' });
  await Promise.all([Metric.deleteMany({ serverId: server._id }), Alert.deleteMany({ serverId: server._id }), server.deleteOne()]);
  await logActivity({ userId: req.user._id, action: 'server_deleted', resourceType: 'server', resourceId: server._id, description: `Deleted server "${server.name}"` });
  res.json({ success: true, message: 'Server deleted' });
});
