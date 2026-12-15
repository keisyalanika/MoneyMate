import express from 'express';
import cors from 'cors';
import apiRouter from './routes';
import { errorHandler, notFound } from './middleware/errorHandler';
import { UPLOADS_ROOT } from './middleware/uploadAvatar';

const app = express();

const allowedOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:3000')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

// Middleware
app.use(
  cors({
    origin(origin, callback) {
      // Request tanpa Origin (mobile app, curl, server-to-server) tetap diizinkan.
      if (!origin) return callback(null, true);
      if (allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(null, false);
    },
  })
);
app.use(express.json({ limit: '1mb' }));
app.use('/uploads', express.static(UPLOADS_ROOT));

// Request logger
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`);
  next();
});

// Root check endpoint
app.get('/', (req, res) => {
  res.json({
    status: 'online',
    app: 'MoneyMate Backend REST API',
    version: '1.0.0',
    documentation: '/docs/API.md'
  });
});

// API Routes
app.use('/api', apiRouter);

// 404 + global error handler (harus paling akhir)
app.use(notFound);
app.use(errorHandler);

export default app;
