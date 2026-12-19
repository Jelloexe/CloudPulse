import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import { rateLimit } from 'express-rate-limit';
import authRoutes from './routes/authRoutes.js';
import serverRoutes from './routes/serverRoutes.js';
import metricRoutes from './routes/metricRoutes.js';
import alertRoutes from './routes/alertRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import activityRoutes from './routes/activityRoutes.js';
import { notFound, errorHandler } from './middleware/errorMiddleware.js';

export function createApp() {
  const app = express();
  const origins = (process.env.CLIENT_URL || 'http://localhost:5173').split(',').map((s) => s.trim());
  app.use(helmet());
  app.use(cors({ origin: origins, credentials: true }));
  app.use(express.json({ limit: '100kb' }));
  if (process.env.NODE_ENV === 'development') app.use(morgan('dev'));

  const authLimiter = rateLimit({ windowMs: 15 * 60e3, limit: process.env.NODE_ENV === 'test' ? 10000 : 100, standardHeaders: true, legacyHeaders: false, message: { success: false, message: 'Too many attempts, try again later' } });

  app.get('/api/health', (req, res) => res.json({ success: true, status: 'ok', simulated: true }));
  app.use('/api/auth', authLimiter, authRoutes);
  app.use('/api/servers', serverRoutes);
  app.use('/api/metrics', metricRoutes);
  app.use('/api/alerts', alertRoutes);
  app.use('/api/dashboard', dashboardRoutes);
  app.use('/api/activity', activityRoutes);
  app.use(notFound);
  app.use(errorHandler);
  return app;
}
