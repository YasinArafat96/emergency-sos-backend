const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');

const connectDB = require('./config/database');
const { initializeSocket } = require('./config/socket');

dotenv.config();

// ======================================================
// ROUTES
// ======================================================

const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/user');
const emergencyRoutes = require('./routes/emergency');
const chatRoutes = require('./routes/chat');
const bloodRoutes = require('./routes/blood');
const communityRoutes = require('./routes/community');
const paymentRoutes = require('./routes/payment');
const featuresRoutes = require('./routes/features');
const alertsRoutes = require('./routes/alerts');
const transportRoutes = require('./routes/transport');

const app = express();

// ======================================================
// SECURITY MIDDLEWARE
// ======================================================

// Allow frontend (localhost:3001) to display
// images/files served from backend (localhost:5000)
app.use(
  helmet({
    crossOriginResourcePolicy: {
      policy: 'cross-origin',
    },
  })
);

// ======================================================
// RATE LIMITING
// ======================================================

// In development, allow a higher limit
// to avoid blocking normal development traffic.
const RATE_LIMIT_MAX =
  process.env.NODE_ENV === 'production'
    ? 100
    : 10000;

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: RATE_LIMIT_MAX,
});

app.use('/api', limiter);

// ======================================================
// CORS
// ======================================================

const allowedOrigins = [
  process.env.CLIENT_URL,
  'http://localhost:3000',
  'http://localhost:3001',
  'http://localhost:5173',
].filter(Boolean);

app.use(
  cors({
    origin: function (origin, callback) {
      // Allow requests with no origin
      // such as mobile apps, Postman or curl
      if (!origin) {
        return callback(null, true);
      }

      // Allow explicitly configured origins
      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      // Allow any localhost port in development
      if (
        process.env.NODE_ENV !== 'production' &&
        /^http:\/\/localhost:\d+$/.test(origin)
      ) {
        return callback(null, true);
      }

      // Allow any origin in production
      // for Vercel preview URLs
      if (process.env.NODE_ENV === 'production') {
        return callback(null, true);
      }

      return callback(
        new Error('Not allowed by CORS')
      );
    },

    credentials: true,
  })
);

// ======================================================
// BODY PARSER
// ======================================================

app.use(
  express.json({
    limit: '10mb',
  })
);

app.use(
  express.urlencoded({
    extended: true,
    limit: '10mb',
  })
);

// ======================================================
// STATIC FILES - CHAT IMAGE / FILE UPLOADS
// ======================================================

// Uploaded files are stored in:
//
// backend/uploads/
//
// Example:
//
// backend/uploads/file-123456789.jpg
//
// They are accessible through:
//
// http://localhost:5000/uploads/file-123456789.jpg

app.use(
  '/uploads',
  express.static(
    path.join(__dirname, '../uploads')
  )
);

// ======================================================
// CONNECT TO MONGODB
// ======================================================

connectDB();

// ======================================================
// SEED DEMO DATA
// ======================================================

// Seed demo data (non-blocking)
const seedDemoData = require('./config/seed');

setTimeout(() => {
  seedDemoData().catch((err) =>
    console.warn(
      'Seed skipped:',
      err.message
    )
  );
}, 1500);

// ======================================================
// API ROUTES
// ======================================================

app.use(
  '/api/auth',
  authRoutes
);

app.use(
  '/api/users',
  userRoutes
);

app.use(
  '/api/emergency',
  emergencyRoutes
);

app.use(
  '/api/chat',
  chatRoutes
);

app.use(
  '/api/blood',
  bloodRoutes
);

app.use(
  '/api/community',
  communityRoutes
);

app.use(
  '/api/payment',
  paymentRoutes
);

app.use(
  '/api/features',
  featuresRoutes
);

app.use(
  '/api/transport',
  transportRoutes
);

app.use(
  '/api/alerts',
  alertsRoutes
);

// ======================================================
// HEALTH CHECK
// ======================================================

app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    message: 'Emergency SOS API is running',
  });
});

// ======================================================
// ERROR HANDLING
// ======================================================

app.use((err, req, res, next) => {
  console.error(err.stack);

  res.status(500).json({
    message: 'Something went wrong!',
  });
});

// ======================================================
// START SERVER
// ======================================================

const PORT =
  process.env.PORT || 5000;

const server = app.listen(
  PORT,
  () => {
    console.log(
      `Server running on port ${PORT}`
    );
  }
);

// ======================================================
// INITIALIZE SOCKET.IO
// ======================================================

initializeSocket(server);

// ======================================================
// EXPORT
// ======================================================

module.exports = {
  app,
  server,
};