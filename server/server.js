require('dotenv').config();
const mongoose = require('mongoose');
const { findConfigProblems } = require('./src/config/env');

const problems = findConfigProblems();
if (problems.length) {
  console.error('Cannot start: fix the following in server/.env (see .env.example):');
  for (const problem of problems) console.error(`  - ${problem}`);
  process.exit(1);
}

const app = require('./src/app');
const connectDB = require('./src/config/db');

const PORT = process.env.PORT || 5000;

(async () => {
  let server;
  try {
    await connectDB(process.env.MONGO_URI);
    server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`API running on :${PORT}`);
});
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }

  // Finish in-flight requests, then close the database connection.
  const shutdown = (signal) => {
    console.log(`${signal} received, shutting down`);
    server.close(async () => {
      await mongoose.disconnect().catch(() => {});
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
})();

process.on('unhandledRejection', (reason) => {
  console.error('Unhandled promise rejection:', reason);
});
