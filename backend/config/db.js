/**
 * DB — Mongoose connection helper with bounded pool size
 * Owner: M01 | Used by: server.js, seed.js
 */
const mongoose = require('mongoose');
const { mongoUri } = require('./index');

module.exports = async () => {
  await mongoose.connect(mongoUri, { maxPoolSize: 10, serverSelectionTimeoutMS: 5000 });
  console.log('[DB] connected');
};
