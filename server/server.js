import 'dotenv/config';
import { createApp } from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { startSimulator, stopSimulator } from './services/monitoringSimulator.js';

if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET is not set. Copy .env.example to .env and configure it.');
  process.exit(1);
}

const port = process.env.PORT || 5000;

try {
  await connectDB();
  console.log('MongoDB connected');
} catch (err) {
  console.error(`MongoDB connection failed (${process.env.MONGO_URI}): ${err.message}`);
  process.exit(1);
}

const server = createApp().listen(port, () => console.log(`CloudPulse API listening on :${port}`));
startSimulator();

async function shutdown(signal) {
  console.log(`${signal} received, shutting down...`);
  stopSimulator();
  server.close(async () => { await disconnectDB(); process.exit(0); });
  setTimeout(() => process.exit(1), 5000).unref();
}
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
