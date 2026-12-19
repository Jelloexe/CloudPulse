import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { setup, teardown, clearDb, registerUser, serverPayload } from './helpers.js';
import Metric from '../models/Metric.js';
import Server from '../models/Server.js';
import { validateMetric, generateMetrics } from '../utils/generateMetrics.js';
import { simulateServer, startSimulator, stopSimulator, isSimulatorRunning } from '../services/monitoringSimulator.js';

let app;
before(async () => { app = await setup(); });
after(teardown);
beforeEach(clearDb);

test('validateMetric accepts valid and rejects out-of-range values', () => {
  assert.deepEqual(validateMetric({ cpu: 10, memory: 20, disk: 30, networkIn: 1, networkOut: 2 }), []);
  assert.equal(validateMetric({ cpu: 101, memory: -1, disk: 30, networkIn: -5, networkOut: 'x' }).length, 4);
});

test('generateMetrics always yields valid, simulated values (1000 iterations)', () => {
  let prev = null;
  for (let i = 0; i < 1000; i++) {
    prev = generateMetrics(prev);
    assert.deepEqual(validateMetric(prev), []);
    assert.equal(prev.isSimulated, true);
  }
});

test('Metric model enforces schema validation', async () => {
  const s = await Server.create({ ...serverPayload(), owner: (await registerUser(app, 'mv')).user._id });
  await assert.rejects(Metric.create({ serverId: s._id, cpu: 150, memory: 1, disk: 1, networkIn: 1, networkOut: 1 }), /cpu/);
  await assert.rejects(Metric.create({ serverId: s._id, cpu: 1, memory: 1, disk: 1, networkIn: -1, networkOut: 1 }), /networkIn/);
});

test('simulation persists simulated metrics and API returns series, summary and latest', async () => {
  const { auth, user } = await registerUser(app, 'met');
  const server = await Server.create({ ...serverPayload(), owner: user._id });
  for (let i = 0; i < 3; i++) await simulateServer(server, { forceOffline: false, forceMetric: { cpu: 10 + i * 10, memory: 20, disk: 30, networkIn: 5, networkOut: 5 } });
  assert.equal(await Metric.countDocuments({ serverId: server._id }), 3);

  const res = await request(app).get(`/api/metrics/${server._id}?range=1h`).set(auth);
  assert.equal(res.status, 200);
  assert.equal(res.body.simulated, true);
  assert.equal(res.body.data.length, 3);
  assert.ok(res.body.data.every((m) => m.isSimulated === true));
  assert.equal(res.body.summary.cpu.min, 10);
  assert.equal(res.body.summary.cpu.max, 30);
  assert.equal(res.body.summary.cpu.avg, 20);

  const latest = await request(app).get(`/api/metrics/${server._id}/latest`).set(auth);
  assert.equal(latest.body.data.cpu, 30);

  const badRange = await request(app).get(`/api/metrics/${server._id}?from=2030-01-02&to=2030-01-01`).set(auth);
  assert.equal(badRange.status, 400);
});

test('simulation never stores invalid metrics', async () => {
  const { user } = await registerUser(app, 'inv');
  const server = await Server.create({ ...serverPayload(), owner: user._id });
  await assert.rejects(simulateServer(server, { forceOffline: false, forceMetric: { cpu: 999, memory: 1, disk: 1, networkIn: 1, networkOut: 1 } }), /Invalid metric/);
  assert.equal(await Metric.countDocuments(), 0);
});

test('simulated outage marks server offline without a metric; recovery returns online', async () => {
  const { user } = await registerUser(app, 'off');
  const server = await Server.create({ ...serverPayload(), owner: user._id });
  await simulateServer(server, { forceOffline: true });
  assert.equal((await Server.findById(server._id)).status, 'offline');
  assert.equal(await Metric.countDocuments(), 0);
  await simulateServer(server, { forceOffline: false, forceMetric: { cpu: 5, memory: 5, disk: 5, networkIn: 1, networkOut: 1 } });
  assert.equal((await Server.findById(server._id)).status, 'online');
});

test('scheduler cannot be initialised twice and stops cleanly', () => {
  assert.equal(startSimulator(60000), true);
  assert.equal(startSimulator(60000), false);
  assert.equal(isSimulatorRunning(), true);
  stopSimulator();
  assert.equal(isSimulatorRunning(), false);
});
