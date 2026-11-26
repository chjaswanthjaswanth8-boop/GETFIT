import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { initDb, isPostgres, dbGet } from './db';

import authRoutes from './routes/authRoutes';
import dashboardRoutes from './routes/dashboardRoutes';
import mealRoutes from './routes/mealRoutes';
import stepRoutes from './routes/stepRoutes';
import waterRoutes from './routes/waterRoutes';
import workoutRoutes from './routes/workoutRoutes';
import bodyRoutes from './routes/bodyRoutes';
import reminderRoutes from './routes/reminderRoutes';
import analyticsRoutes from './routes/analyticsRoutes';
import notificationRoutes from './routes/notificationRoutes';
import aiRoutes from './routes/aiRoutes';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// CORS Configuration for Production & Development
const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:3000',
  'http://127.0.0.1:5173',
  process.env.FRONTEND_URL,
  process.env.CORS_ORIGIN
].filter(Boolean) as string[];

app.use(cors({
  origin: (origin, callback) => {
    // Allow non-browser requests (mobile apps, Capacitor, curl)
    if (!origin) return callback(null, true);

    // In non-production or if wildcards permitted
    if (process.env.NODE_ENV !== 'production' || process.env.CORS_ALLOW_ALL === 'true') {
      return callback(null, true);
    }

    try {
      const url = new URL(origin);
      const isAllowed = allowedOrigins.some(o => o === origin) ||
        url.hostname.endsWith('.vercel.app');

      if (isAllowed) {
        return callback(null, true);
      }
    } catch {
      // invalid URL origin
    }

    return callback(new Error(`Origin ${origin} not allowed by CORS`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-custom-api-key']
}));

app.use(express.json({ limit: '20mb' }));
app.use(express.urlencoded({ extended: true, limit: '20mb' }));

// Ensure uploads folder exists
const uploadsDir = path.resolve(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Serve uploaded files statically
app.use('/uploads', express.static(uploadsDir));

// Health Check Endpoint (Required for Render & Cloud Monitoring)
app.get(['/health', '/api/health'], async (_req, res) => {
  try {
    let dbStatus = 'healthy';
    let dbType = isPostgres ? 'postgresql' : 'sqlite';
    try {
      await dbGet('SELECT 1');
    } catch (e: any) {
      dbStatus = `degraded: ${e.message}`;
    }

    res.json({
      status: dbStatus === 'healthy' ? 'healthy' : 'degraded',
      service: 'GETFIT Cloud API',
      version: '1.0.0',
      uptime_seconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
      database: {
        type: dbType,
        status: dbStatus
      },
      storage: process.env.SUPABASE_URL ? 'supabase_cloud' : 'local_disk',
      environment: process.env.NODE_ENV || 'production'
    });
  } catch (err: any) {
    res.status(500).json({ status: 'unhealthy', error: err.message });
  }
});

// Mount API routes
app.use('/api/auth', authRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/meals', mealRoutes);
app.use('/api/steps', stepRoutes);
app.use('/api/water', waterRoutes);
app.use('/api/workouts', workoutRoutes);
app.use('/api/body', bodyRoutes);
app.use('/api/reminders', reminderRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/ai', aiRoutes);
app.use('/ai', aiRoutes);

// Direct requested route aliases for food & fitness history
app.get('/api/food/history', (req, res, next) => {
  req.url = '/food/history';
  aiRoutes(req, res, next);
});
app.get('/api/fitness/photo-history', (req, res, next) => {
  req.url = '/fitness/photo-history';
  aiRoutes(req, res, next);
});

// Health check endpoint
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'online',
    service: 'GETFIT API Server',
    version: '1.0.0',
    timestamp: new Date().toISOString()
  });
});

// Global error handler
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('Unhandled Server Error:', err);
  res.status(500).json({ error: err.message || 'Internal Server Error' });
});

async function startServer() {
  try {
    await initDb();
    app.listen(PORT, () => {
      console.log(`🚀 GETFIT API Server running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('❌ Failed to initialize database:', err);
    process.exit(1);
  }
}

startServer();

