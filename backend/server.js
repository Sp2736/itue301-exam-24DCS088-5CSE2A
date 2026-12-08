/**
 * Server — Application entry point, DB connection, and listener registration
 * Owner: M01, M06 | Used by: npm start
 */
const { port } = require('./config');
const connectDB = require('./config/db');
const app = require('./app');

// Register async appointment reminder and notification listeners once at startup
require('./listeners/reminderListener');
require('./listeners/notificationListener');

connectDB()
  .then(() => app.listen(port, () => console.log(`[SERVER] http://localhost:${port}`)))
  .catch((e) => {
    console.error('[DB] connection failed:', e.message);
    process.exit(1);
  });
