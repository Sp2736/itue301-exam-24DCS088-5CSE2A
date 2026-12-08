/**
 * AdminSystemController — Runtime instance, cache adapter, and jobQueue monitor
 * Owner: A08 | Used by: routes/admin.routes
 */
const { instanceId, demoMode } = require('../../config');
const cacheAdapter = require('../../cache/cacheAdapter');
const jobQueue = require('../../queue/jobQueue');

exports.getSystem = (req, res) => {
  res.json({
    success: true,
    data: {
      instanceId,
      uptimeSec: Math.round(process.uptime()),
      cache: cacheAdapter.stats(),
      queue: jobQueue.stats(),
      env: { demoMode },
    },
  });
};

exports.clearCache = (req, res) => {
  cacheAdapter.flush();
  res.json({ success: true, message: 'Cache cleared' });
};
