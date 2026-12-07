/**
 * Vercel serverless entry point. Vercel imports this file instead of
 * running server.js, so there is no app.listen(): we reuse a single
 * MongoDB connection across warm invocations and hand each request to the
 * Express app.
 */
const mongoose = require('mongoose');
const app = require('../app');
const connectDB = require('../config/db');

let connecting = null;

async function ensureDb() {
  if (mongoose.connection.readyState === 1) return;
  if (!connecting) {
    connecting = connectDB().catch((err) => {
      connecting = null;
      throw err;
    });
  }
  await connecting;
}

module.exports = async (req, res) => {
  try {
    await ensureDb();
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('[vercel] MongoDB connection failed:', err.message);
    res.statusCode = 503;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ success: false, message: 'Database unavailable' }));
    return;
  }
  return app(req, res);
};
