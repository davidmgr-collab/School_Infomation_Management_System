
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');

const db = require('./config/db');
const routes = require('./routes');

const app = express();

app.use(helmet());

app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173'
  })
);

app.use(express.json({ limit: '1mb' }));

app.use('/api', routes);

// ==========================================
// ERROR HANDLING
// ==========================================

app.use((err, req, res, next) => {
  console.error(err);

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

  return res.status(400).json({
    message: err.message || 'Internal server error.'
  });
});

// ==========================================
// START SERVER
// ==========================================

const PORT = Number(process.env.PORT || 5000);

(async () => {
  try {
    await db.query('SELECT 1');

    console.log('Database connected successfully.');

    app.listen(PORT, () => {
      console.log(
        `SIMS API running at http://localhost:${PORT}/api`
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
