import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { setup, teardown, clearDb, registerUser, serverPayload } from './helpers.js';
import Alert from '../models/Alert.js';
import Server from '../models/Server.js';
import { evaluateThresholds } from '../utils/generateMetrics.js';
import { simulateServer } from '../services/monitoringSimulator.js';
import { evaluateMetricAlerts } from '../services/alertService.js';

let app;
before(async () => { app = await setup(); });
after(teardown);
beforeEach(clearDb);

const TH = { cpu: 80, memory: 80, disk: 85, network: 800 };
const base = { cpu: 10, memory: 10, disk: 10, networkIn: 10, networkOut: 10 };
const mk = async (name = 'a') => {
  const u = await registerUser(app, name);
  const server = await Server.create({ ...serverPayload(), owner: u.user._id });
  return { ...u, server };
};

test('threshold detection: none, warning and critical', () => {
  assert.deepEqual(evaluateThresholds(base, TH), []);
  const w = evaluateThresholds({ ...base, cpu: 85 }, TH);
  assert.equal(w.length, 1);
  assert.equal(w[0].severity, 'warning');
  const c = evaluateThresholds({ ...base, cpu: 95, networkIn: 450, networkOut: 450 }, TH);
  assert.equal(c.find((b) => b.metricType === 'cpu').severity, 'critical');
  assert.equal(c.find((b) => b.metricType === 'network').severity, 'warning');
});

test('breach creates an alert and marks server as warning', async () => {
  const { server } = await mk();
  await simulateServer(server, { forceOffline: false, forceMetric: { ...base, cpu: 85 } });
  const alerts = await Alert.find({});
  assert.equal(alerts.length, 1);
  assert.equal(alerts[0].metricType, 'cpu');
  assert.equal(alerts[0].value, 85);
  assert.equal(alerts[0].threshold, 80);
  assert.equal((await Server.findById(server._id)).status, 'warning');
});

test('duplicate active alerts are not created; severity escalates', async () => {
  const { server } = await mk();
  for (let i = 0; i < 5; i++) await simulateServer(server, { forceOffline: false, forceMetric: { ...base, cpu: 82 } });
  assert.equal(await Alert.countDocuments({ status: 'active' }), 1);
  await simulateServer(server, { forceOffline: false, forceMetric: { ...base, cpu: 97 } });
  const alerts = await Alert.find({});
  assert.equal(alerts.length, 1);
  assert.equal(alerts[0].severity, 'critical');
});

test('concurrent evaluation still yields a single active alert (unique index)', async () => {
  const { server } = await mk();
  const metric = { ...base, cpu: 90 };
  await Promise.all(Array.from({ length: 6 }, () => evaluateMetricAlerts(server, metric)));
  assert.equal(await Alert.countDocuments({ metricType: 'cpu', status: 'active' }), 1);
});

test('resolve alert, then a new breach can raise a fresh alert', async () => {
  const { server, auth } = await mk();
  await simulateServer(server, { forceOffline: false, forceMetric: { ...base, cpu: 90 } });
  const alert = await Alert.findOne({});
  const res = await request(app).patch(`/api/alerts/${alert._id}/resolve`).set(auth);
  assert.equal(res.status, 200);
  assert.equal(res.body.data.status, 'resolved');
  assert.ok(res.body.data.resolvedAt);
  assert.equal((await request(app).patch(`/api/alerts/${alert._id}/resolve`).set(auth)).status, 409);

  await simulateServer(server, { forceOffline: false, forceMetric: { ...base, cpu: 90 } });
  assert.equal(await Alert.countDocuments({}), 2);
  const logs = (await request(app).get('/api/activity').set(auth)).body.data.map((l) => l.action);
  assert.ok(logs.includes('alert_created') && logs.includes('alert_resolved'));
});

test('alert listing filters and ownership isolation', async () => {
  const a = await mk('own');
  const b = await registerUser(app, 'other');
  await simulateServer(a.server, { forceOffline: false, forceMetric: { ...base, cpu: 85, memory: 99 } });
  const all = await request(app).get('/api/alerts').set(a.auth);
  assert.equal(all.body.data.length, 2);
  assert.equal(all.body.data[0].server.name, 'test-server');
  assert.equal((await request(app).get('/api/alerts?severity=critical').set(a.auth)).body.data.length, 1);
  assert.equal((await request(app).get('/api/alerts?status=resolved').set(a.auth)).body.data.length, 0);
  assert.equal((await request(app).get(`/api/alerts?serverId=${a.server._id}`).set(a.auth)).body.data.length, 2);
  assert.equal((await request(app).get('/api/alerts?serverId=xyz').set(a.auth)).status, 400);

  const id = all.body.data[0]._id;
  assert.equal((await request(app).get('/api/alerts').set(b.auth)).body.data.length, 0);
  assert.equal((await request(app).get(`/api/alerts/${id}`).set(b.auth)).status, 404);
  assert.equal((await request(app).patch(`/api/alerts/${id}/resolve`).set(b.auth)).status, 404);
  assert.equal((await Alert.findById(id)).status, 'active');
});
