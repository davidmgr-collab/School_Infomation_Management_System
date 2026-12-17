
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');

const db = require('./config/db');
const routes = require('./routes');

const app = express();

// ==========================================
// CONFIGURATION
// ==========================================

const PORT = Number(process.env.PORT || 5000);

// Normalize frontend origins.
// This removes accidental trailing slashes.

const normalizeOrigin = (origin) => {
  return String(origin || '')
    .trim()
    .replace(/\/+$/, '');
};

// Read allowed frontend origins from Render environment.

const configuredOrigins = process.env.CLIENT_ORIGIN
  ? process.env.CLIENT_ORIGIN.split(',').map(normalizeOrigin).filter(Boolean)
  : ['http://localhost:5173'];

// Add local development origin when running locally.
// It will not override the configured production origins.

const allowedOrigins = [
  ...new Set(configuredOrigins)
];

console.log('Allowed frontend origins:', allowedOrigins);

// ==========================================
// SECURITY MIDDLEWARE
// ==========================================

app.use(helmet());

// ==========================================
// CORS CONFIGURATION
// ==========================================

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests without an Origin header,
      // such as server-to-server requests and health checks.

      if (!origin) {
        return callback(null, true);
      }

      const normalizedOrigin = normalizeOrigin(origin);

      if (allowedOrigins.includes(normalizedOrigin)) {
        return callback(null, true);
      }

      console.error(
        `CORS blocked request from origin: ${origin}`
      );

      return callback(
        new Error('Origin not allowed by CORS.')
      );
    },

    methods: [
      'GET',
      'POST',
      'PUT',
      'PATCH',
      'DELETE',
      'OPTIONS'
    ],

    allowedHeaders: [
      'Content-Type',
      'Authorization'
    ],

    credentials: true,

    optionsSuccessStatus: 204
  })
);

// ==========================================
// BODY PARSING
// ==========================================

app.use(express.json({ limit: '1mb' }));

// ==========================================
// API ROUTES
// ==========================================

app.use('/api', routes);

// ==========================================
// ERROR HANDLING
// ==========================================

app.use((err, req, res, next) => {
  console.error(err);

  if (err.message === 'Origin not allowed by CORS.') {
    return res.status(403).json({
      message: 'This frontend origin is not allowed.'
    });
  }

  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({
      message: 'The PDF must not exceed 10 MB.'
    });
  }

  if (err.code === 'LIMIT_FILE_COUNT') {
    return res.status(400).json({
      message: 'Only one PDF document can be uploaded.'
    });
  }

  return res.status(err.status || 500).json({
    message: err.message || 'Internal server error.'
  });
});

// ==========================================
// START SERVER
// ==========================================

(async () => {
  try {
    await db.query('SELECT 1');

    console.log('Database connected successfully.');

    app.listen(PORT, () => {
      console.log(
        `SIMS API running on port ${PORT}`
      );
    });

  } catch (error) {
    console.error(
      'Database connection failed:',
      error.message
    );

    process.exit(1);
  }
})();

module.exports = app;
