import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { setup, teardown, clearDb, registerUser, serverPayload } from './helpers.js';

let app;
before(async () => { app = await setup(); });
after(teardown);
beforeEach(clearDb);

test('server CRUD lifecycle with activity logging', async () => {
  const { auth } = await registerUser(app, 'crud');
  const created = await request(app).post('/api/servers').set(auth).send(serverPayload());
  assert.equal(created.status, 201);
  const id = created.body.data._id;
  assert.equal(created.body.data.thresholds.cpu, 80);

  const list = await request(app).get('/api/servers').set(auth);
  assert.equal(list.body.data.length, 1);
  assert.deepEqual(list.body.regions, ['us-east-1']);

  const one = await request(app).get(`/api/servers/${id}`).set(auth);
  assert.equal(one.body.data.name, 'test-server');

  const upd = await request(app).put(`/api/servers/${id}`).set(auth).send({ name: 'renamed', thresholds: { cpu: 60 } });
  assert.equal(upd.body.data.name, 'renamed');
  assert.equal(upd.body.data.thresholds.cpu, 60);
  assert.equal(upd.body.data.thresholds.memory, 80);

  const del = await request(app).delete(`/api/servers/${id}`).set(auth);
  assert.equal(del.status, 200);
  assert.equal((await request(app).get(`/api/servers/${id}`).set(auth)).status, 404);

  const logs = await request(app).get('/api/activity').set(auth);
  const actions = logs.body.data.map((l) => l.action);
  for (const a of ['user_registered', 'server_created', 'server_updated', 'server_deleted']) assert.ok(actions.includes(a), a);
});

test('validates server input and ids', async () => {
  const { auth } = await registerUser(app, 'val');
  const bad = await request(app).post('/api/servers').set(auth).send({ name: '', hostname: 'bad host!', environment: 'Moon', thresholds: { cpu: 500 } });
  assert.equal(bad.status, 400);
  assert.ok(bad.body.errors.length >= 4);
  assert.equal((await request(app).get('/api/servers/not-an-id').set(auth)).status, 400);
});

test('search and filters', async () => {
  const { auth } = await registerUser(app, 'filt');
  await request(app).post('/api/servers').set(auth).send(serverPayload({ name: 'alpha', region: 'eu-west-1', environment: 'Staging' }));
  await request(app).post('/api/servers').set(auth).send(serverPayload({ name: 'beta', hostname: 'beta.local' }));
  assert.equal((await request(app).get('/api/servers?search=alp').set(auth)).body.data.length, 1);
  assert.equal((await request(app).get('/api/servers?region=eu-west-1').set(auth)).body.data.length, 1);
  assert.equal((await request(app).get('/api/servers?environment=Production').set(auth)).body.data.length, 1);
  assert.equal((await request(app).get('/api/servers?status=offline').set(auth)).body.data.length, 0);
  assert.equal((await request(app).get('/api/servers?limit=1').set(auth)).body.pagination.pages, 2);
});

test('users cannot access, modify or delete other users servers', async () => {
  const a = await registerUser(app, 'owner');
  const b = await registerUser(app, 'intruder');
  const id = (await request(app).post('/api/servers').set(a.auth).send(serverPayload())).body.data._id;

  assert.equal((await request(app).get('/api/servers').set(b.auth)).body.data.length, 0);
  assert.equal((await request(app).get(`/api/servers/${id}`).set(b.auth)).status, 404);
  assert.equal((await request(app).put(`/api/servers/${id}`).set(b.auth).send({ name: 'hacked' })).status, 404);
  assert.equal((await request(app).delete(`/api/servers/${id}`).set(b.auth)).status, 404);
  assert.equal((await request(app).get(`/api/metrics/${id}`).set(b.auth)).status, 404);
  assert.equal((await request(app).get(`/api/metrics/${id}/latest`).set(b.auth)).status, 404);
  const still = await request(app).get(`/api/servers/${id}`).set(a.auth);
  assert.equal(still.body.data.name, 'test-server');
});
