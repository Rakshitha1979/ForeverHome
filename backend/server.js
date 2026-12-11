require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { rateLimit } = require('express-rate-limit');
const path = require('path');
const connectDB = require('./config/db');

const authRoutes = require('./routes/authRoutes');
const profileRoutes = require('./routes/profileRoutes');
const animalRoutes = require('./routes/animalRoutes');
const applicationRoutes = require('./routes/applicationRoutes');
const adminRoutes = require('./routes/adminRoutes');
const favoriteRoutes = require('./routes/favoriteRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const visitRoutes = require('./routes/visitRoutes');

const app = express();

// Trust first proxy (required on Render for accurate client IP in rate limiting)
app.set('trust proxy', 1);

// Security headers (allow cross-origin loading for /uploads images)
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

// Parse comma-separated FRONTEND_URL origins safely (fallback to localhost in dev)
const rawOrigins = process.env.FRONTEND_URL || 'http://localhost:5173';
const allowedOrigins = rawOrigins
  .split(',')
  .map((o) => o.trim().replace(/\/+$/, ''))
  .filter((o) => {
    if (!o) return false;
    try {
      const parsed = new URL(o);
      return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
      console.warn(`Ignoring invalid FRONTEND_URL origin: "${o}"`);
      return false;
    }
  });

// Restrict CORS to explicitly configured origins
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow non-browser / same-origin requests with no Origin header (e.g. health checks)
      if (!origin) return callback(null, true);
      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
  })
);

// Rate limiter for authentication endpoints (20/15min in production, 200/15min otherwise)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'production' ? 20 : 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: 'Too many authentication attempts from this IP. Please try again after 15 minutes.',
  },
});

app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);

// Parse incoming JSON payloads
app.use(express.json());

// Serve uploaded animal photos statically
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Health check endpoint
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', app: 'Forever Home API' });
});

// Mount API routes
app.use('/api/auth', authRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/animals', animalRoutes);
app.use('/api/applications', applicationRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/favorites', favoriteRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/visits', visitRoutes);

// 404 handler for unknown API routes
app.use('/api/*', (_req, res) => {
  res.status(404).json({ message: 'API endpoint not found.' });
});

// Global error handler — never leaks internal details in production
app.use((err, _req, res, _next) => {
  const statusCode = err.statusCode || (err.name === 'ValidationError' ? 400 : 500);
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    console.error('Server error:', err);
  }

  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ message: messages.join(', ') });
  }

  if (err.code === 11000) {
    return res.status(409).json({ message: 'Duplicate value violates unique constraint.' });
  }

  res.status(statusCode).json({
    message:
      isProd && statusCode === 500
        ? 'An unexpected server error occurred. Please try again later.'
        : err.message || 'Internal server error.',
  });
});

// Start server when run directly
if (require.main === module) {
  const PORT = process.env.PORT || 5000;
  connectDB().then(() => {
    app.listen(PORT, () => {
      console.log(`Forever Home backend running on http://localhost:${PORT}`);
    });
  });
}

module.exports = app;
