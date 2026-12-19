import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { setup, teardown, clearDb, registerUser } from './helpers.js';

let app;
before(async () => { app = await setup(); });
after(teardown);
beforeEach(clearDb);

test('registers a user, returns token and never exposes password hash', async () => {
  const res = await request(app).post('/api/auth/register').send({ name: 'Ann', email: 'Ann@Test.dev', password: 'Password123' });
  assert.equal(res.status, 201);
  assert.ok(res.body.token);
  assert.equal(res.body.user.email, 'ann@test.dev');
  assert.equal(res.body.user.passwordHash, undefined);
  assert.ok(!JSON.stringify(res.body).includes('$2'));
});

test('rejects invalid registration input', async () => {
  const res = await request(app).post('/api/auth/register').send({ name: 'A', email: 'bad', password: '123' });
  assert.equal(res.status, 400);
  assert.equal(res.body.errors.length, 3);
});

test('rejects duplicate registration (case-insensitive)', async () => {
  await registerUser(app, 'dup');
  const res = await request(app).post('/api/auth/register').send({ name: 'Dup', email: 'DUP@test.dev', password: 'Password123' });
  assert.equal(res.status, 409);
});

test('logs in with valid credentials', async () => {
  await registerUser(app, 'login');
  const res = await request(app).post('/api/auth/login').send({ email: 'login@test.dev', password: 'Password123' });
  assert.equal(res.status, 200);
  assert.ok(res.body.token);
});

test('rejects invalid credentials with a generic message', async () => {
  await registerUser(app, 'bad');
  const wrongPw = await request(app).post('/api/auth/login').send({ email: 'bad@test.dev', password: 'WrongPass1' });
  const noUser = await request(app).post('/api/auth/login').send({ email: 'none@test.dev', password: 'WrongPass1' });
  assert.equal(wrongPw.status, 401);
  assert.equal(noUser.status, 401);
  assert.equal(wrongPw.body.message, noUser.body.message);
});

test('blocks unauthorized, malformed and expired tokens', async () => {
  const { user } = await registerUser(app, 'tok');
  assert.equal((await request(app).get('/api/auth/me')).status, 401);
  assert.equal((await request(app).get('/api/servers')).status, 401);
  assert.equal((await request(app).get('/api/servers').set('Authorization', 'Bearer garbage')).status, 401);
  const expired = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: -10 });
  const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${expired}`);
  assert.equal(res.status, 401);
  assert.match(res.body.message, /expired/i);
});

test('GET /me, profile update and password change', async () => {
  const { auth } = await registerUser(app, 'me');
  const me = await request(app).get('/api/auth/me').set(auth);
  assert.equal(me.body.user.email, 'me@test.dev');
  const upd = await request(app).put('/api/auth/profile').set(auth).send({ name: 'New Name', preferences: { refreshInterval: 30 } });
  assert.equal(upd.body.user.name, 'New Name');
  assert.equal(upd.body.user.preferences.refreshInterval, 30);
  const bad = await request(app).put('/api/auth/profile').set(auth).send({ preferences: { refreshInterval: 1 } });
  assert.equal(bad.status, 400);
  const wrong = await request(app).put('/api/auth/change-password').set(auth).send({ currentPassword: 'nope', newPassword: 'Another123' });
  assert.equal(wrong.status, 400);
  const ok = await request(app).put('/api/auth/change-password').set(auth).send({ currentPassword: 'Password123', newPassword: 'Another123' });
  assert.equal(ok.status, 200);
  const relog = await request(app).post('/api/auth/login').send({ email: 'me@test.dev', password: 'Another123' });
  assert.equal(relog.status, 200);
});
