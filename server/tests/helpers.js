import mongoose from 'mongoose';
import request from 'supertest';

process.env.JWT_SECRET = 'test_secret';
process.env.NODE_ENV = 'test';
process.env.CLIENT_URL = 'http://localhost:5173';

let mem;
export async function setup() {
  let uri = process.env.MONGO_URI_TEST;
  if (uri) {
    uri = uri.replace(/\/[^/]*$/, `/cloudpulse_test_${process.pid}_${Date.now()}`);
  } else {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    mem = await MongoMemoryServer.create();
    uri = mem.getUri();
  }
  await mongoose.connect(uri);
  // make sure indexes (incl. unique partial alert index) exist before tests run
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
  const { createApp } = await import('../app.js');
  return createApp();
}

export async function teardown() {
  if (process.env.MONGO_URI_TEST) await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  if (mem) await mem.stop();
}

export async function clearDb() {
  await Promise.all(Object.values(mongoose.connection.collections).map((c) => c.deleteMany({})));
}

export async function registerUser(app, n = 'a') {
  const res = await request(app).post('/api/auth/register').send({ name: `User ${n}`, email: `${n}@test.dev`, password: 'Password123' });
  return { token: res.body.token, user: res.body.user, auth: { Authorization: `Bearer ${res.body.token}` } };
}

export const serverPayload = (over = {}) => ({
  name: 'test-server', hostname: 'test-server.local', region: 'us-east-1', environment: 'Production', description: 'x',
  thresholds: { cpu: 80, memory: 80, disk: 85, network: 800 }, ...over,
});
