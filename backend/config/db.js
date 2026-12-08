/**
 * DB — Mongoose connection helper with bounded pool size
 * Owner: M01 | Used by: server.js, seed.js
 */
const mongoose = require('mongoose');
const { mongoUri } = require('./index');

module.exports = async () => {
  await mongoose.connect(mongoUri, /** @type {any} */ ({ maxPoolSize: 10 }));
  console.log('[DB] connected');
};
