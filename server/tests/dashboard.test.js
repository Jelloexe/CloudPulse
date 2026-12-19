import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { setup, teardown, clearDb, registerUser, serverPayload } from './helpers.js';
import Server from '../models/Server.js';
import { simulateServer } from '../services/monitoringSimulator.js';

let app;
before(async () => { app = await setup(); });
after(teardown);
beforeEach(clearDb);

const m = (cpu) => ({ cpu, memory: 40, disk: 40, networkIn: 10, networkOut: 20 });

test('dashboard stats aggregate only the caller data', async () => {
  const a = await registerUser(app, 'dash');
  const b = await registerUser(app, 'dash2');
  const s1 = await Server.create({ ...serverPayload({ name: 's1' }), owner: a.user._id });
  const s2 = await Server.create({ ...serverPayload({ name: 's2' }), owner: a.user._id });
  const s3 = await Server.create({ ...serverPayload({ name: 's3' }), owner: a.user._id });
  await Server.create({ ...serverPayload({ name: 'other' }), owner: b.user._id });
  await simulateServer(s1, { forceOffline: false, forceMetric: m(20) });
  await simulateServer(s2, { forceOffline: false, forceMetric: m(95) });
  await simulateServer(s3, { forceOffline: true });

  const res = await request(app).get('/api/dashboard/stats').set(a.auth);
  assert.equal(res.status, 200);
  const d = res.body.data;
  assert.equal(d.totalServers, 3);
  assert.equal(d.onlineServers, 1);
  assert.equal(d.warningServers, 1);
  assert.equal(d.offlineServers, 1);
  assert.equal(d.activeAlerts, 2); // cpu critical + availability
  assert.equal(d.criticalAlerts, 2);
  assert.equal(d.healthScore, Math.round((100 + 60) / 3));
  assert.equal(d.servers.length, 3);
  assert.equal(d.recentAlerts.length, 2);
  assert.ok(d.lastUpdated);

  const other = (await request(app).get('/api/dashboard/stats').set(b.auth)).body.data;
  assert.equal(other.totalServers, 1);
  assert.equal(other.activeAlerts, 0);
});

test('dashboard metrics are bucketed, summed for network and filterable by server', async () => {
  const a = await registerUser(app, 'dm');
  const s1 = await Server.create({ ...serverPayload({ name: 's1' }), owner: a.user._id });
  const s2 = await Server.create({ ...serverPayload({ name: 's2' }), owner: a.user._id });
  await simulateServer(s1, { forceOffline: false, forceMetric: m(20) });
  await simulateServer(s2, { forceOffline: false, forceMetric: m(40) });

  const all = (await request(app).get('/api/dashboard/metrics?range=1h').set(a.auth)).body;
  assert.equal(all.simulated, true);
  assert.equal(all.data.length, 1);
  assert.equal(all.data[0].cpu, 30);
  assert.equal(all.data[0].networkIn, 20);

  const one = (await request(app).get(`/api/dashboard/metrics?range=1h&serverId=${s1._id}`).set(a.auth)).body;
  assert.equal(one.data[0].cpu, 20);

  const b = await registerUser(app, 'dm2');
  assert.equal((await request(app).get(`/api/dashboard/metrics?serverId=${s1._id}`).set(b.auth)).status, 404);
  assert.equal((await request(app).get('/api/dashboard/metrics').set(b.auth)).body.data.length, 0);
});

test('dashboard endpoints require authentication; unknown routes 404 as JSON', async () => {
  assert.equal((await request(app).get('/api/dashboard/stats')).status, 401);
  const r = await request(app).get('/api/nope');
  assert.equal(r.status, 404);
  assert.equal(r.body.success, false);
});

test('seed script is idempotent', async () => {
  const { seed } = await import('../scripts/seed.js');
  const first = await seed();
  const second = await seed();
  assert.equal(first.serversCreated, 5);
  assert.equal(second.serversCreated, 0);
  assert.equal(second.metricsInserted, 0);
  assert.equal(second.alertsCreated, 0);
  assert.equal(await Server.countDocuments(), 5);
});
