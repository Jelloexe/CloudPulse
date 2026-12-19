// DEVELOPMENT-ONLY demo data. Safe to rerun (idempotent). Use `npm run seed -- --reset` to rebuild demo data.
// Demo credentials: demo@cloudpulse.dev / Demo@12345  (never use in production)
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { connectDB, disconnectDB } from '../config/db.js';
import User from '../models/User.js';
import Server from '../models/Server.js';
import Metric from '../models/Metric.js';
import Alert from '../models/Alert.js';
import ActivityLog from '../models/ActivityLog.js';
import { generateMetrics } from '../utils/generateMetrics.js';

export const DEMO = { name: 'Demo User', email: 'demo@cloudpulse.dev', password: 'Demo@12345' };

const SERVERS = [
  { name: 'api-prod-01', hostname: 'api-prod-01.us-east.example.internal', region: 'us-east-1', environment: 'Production', description: 'Primary production API node (simulated)', thresholds: { cpu: 80, memory: 85, disk: 85, network: 900 } },
  { name: 'db-prod-01', hostname: 'db-prod-01.eu-west.example.internal', region: 'eu-west-1', environment: 'Production', description: 'Production database host (simulated)', thresholds: { cpu: 75, memory: 85, disk: 80, network: 700 } },
  { name: 'web-staging-01', hostname: 'web-staging-01.ap-south.example.internal', region: 'ap-south-1', environment: 'Staging', description: 'Staging web frontend (simulated)', thresholds: { cpu: 80, memory: 80, disk: 85, network: 600 } },
  { name: 'worker-staging-02', hostname: 'worker-staging-02.us-west.example.internal', region: 'us-west-2', environment: 'Staging', description: 'Background job worker (simulated)', thresholds: { cpu: 70, memory: 80, disk: 85, network: 500 } },
  { name: 'dev-sandbox-01', hostname: 'dev-sandbox-01.eu-central.example.internal', region: 'eu-central-1', environment: 'Development', description: 'Developer sandbox (simulated)', thresholds: { cpu: 85, memory: 85, disk: 90, network: 400 } },
];

export async function seed({ reset = false } = {}) {
  let user = await User.findOne({ email: DEMO.email });
  if (reset && user) {
    const ids = (await Server.find({ owner: user._id }).select('_id')).map((s) => s._id);
    await Promise.all([
      Metric.deleteMany({ serverId: { $in: ids } }), Alert.deleteMany({ owner: user._id }),
      ActivityLog.deleteMany({ userId: user._id }), Server.deleteMany({ owner: user._id }),
    ]);
  }
  if (!user) {
    user = await User.create({ name: DEMO.name, email: DEMO.email, passwordHash: await bcrypt.hash(DEMO.password, 10) });
    await ActivityLog.create({ userId: user._id, action: 'user_registered', resourceType: 'user', resourceId: user._id, description: 'Demo user created by seed script', timestamp: new Date(Date.now() - 26 * 3600e3) });
  }

  const created = [];
  const servers = [];
  for (const def of SERVERS) {
    let s = await Server.findOne({ owner: user._id, name: def.name });
    if (!s) {
      s = await Server.create({ ...def, owner: user._id });
      created.push(s);
      await ActivityLog.create({ userId: user._id, action: 'server_created', resourceType: 'server', resourceId: s._id, description: `Created server "${s.name}" (${s.region}, ${s.environment})`, timestamp: new Date(Date.now() - 25 * 3600e3) });
    }
    servers.push(s);
  }

  // Historical metrics: 24h at 5-minute resolution, only for servers without history
  let metricCount = 0;
  const STEP = 5 * 60e3, POINTS = 288, now = Date.now();
  for (const s of servers) {
    if (await Metric.exists({ serverId: s._id })) continue;
    const docs = [];
    let prev = null;
    for (let i = POINTS; i >= 1; i--) {
      prev = generateMetrics(prev);
      docs.push({ serverId: s._id, ...prev, timestamp: new Date(now - i * STEP), isSimulated: true });
    }
    await Metric.insertMany(docs);
    metricCount += docs.length;
    const last = docs[docs.length - 1];
    s.lastMetricAt = last.timestamp;
    s.status = last.cpu >= s.thresholds.cpu || last.memory >= s.thresholds.memory ? 'warning' : 'online';
    await s.save();
  }

  // Sample alerts (only when the demo user has none)
  let alertCount = 0;
  if (!(await Alert.exists({ owner: user._id }))) {
    const [api, db, web, worker] = servers;
    const ago = (h) => new Date(now - h * 3600e3);
    const samples = [
      { s: api, metricType: 'cpu', severity: 'critical', value: 93.4, threshold: api.thresholds.cpu, status: 'active', at: ago(1) },
      { s: db, metricType: 'disk', severity: 'warning', value: 83.1, threshold: db.thresholds.disk, status: 'active', at: ago(3) },
      { s: web, metricType: 'memory', severity: 'warning', value: 82.5, threshold: web.thresholds.memory, status: 'resolved', at: ago(9), resolved: ago(8) },
      { s: worker, metricType: 'network', severity: 'critical', value: 780, threshold: worker.thresholds.network, status: 'resolved', at: ago(14), resolved: ago(13) },
    ];
    for (const a of samples) {
      const unit = a.metricType === 'network' ? ' Mbps' : '%';
      const label = a.metricType[0].toUpperCase() + a.metricType.slice(1);
      const alert = await Alert.create({
        serverId: a.s._id, owner: user._id, metricType: a.metricType, severity: a.severity,
        message: `${label} at ${a.value}${unit} exceeded threshold of ${a.threshold}${unit} (simulated)`,
        value: a.value, threshold: a.threshold, status: a.status, resolvedAt: a.resolved || null, resolvedBy: a.resolved ? user._id : null,
        createdAt: a.at, updatedAt: a.resolved || a.at,
      });
      await ActivityLog.create({ userId: user._id, action: 'alert_created', resourceType: 'alert', resourceId: alert._id, description: `${a.severity.toUpperCase()} alert on ${a.s.name}: ${alert.message}`, timestamp: a.at });
      if (a.resolved) await ActivityLog.create({ userId: user._id, action: 'alert_resolved', resourceType: 'alert', resourceId: alert._id, description: `Resolved ${a.severity} ${a.metricType} alert`, timestamp: a.resolved });
      alertCount++;
    }
  }
  return { user: user.email, serversCreated: created.length, metricsInserted: metricCount, alertsCreated: alertCount };
}

// Run only when executed directly
if (import.meta.url === new URL(process.argv[1], 'file:///').href || process.argv[1]?.endsWith('seed.js')) {
  try {
    await connectDB();
    const result = await seed({ reset: process.argv.includes('--reset') });
    console.log('Seed complete:', result);
    console.log(`DEV-ONLY demo login: ${DEMO.email} / ${DEMO.password}`);
  } catch (e) {
    console.error('Seed failed:', e.message);
    process.exitCode = 1;
  } finally {
    await disconnectDB();
  }
}
