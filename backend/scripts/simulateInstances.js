/**
 * SimulateInstances — Spawns 3 local backend instances on ports 5001-5003 sharing MONGO_URI
 * Owner: A08 | Used by: node scripts/simulateInstances.js
 */
const { spawn } = require('child_process');

const INSTANCES = [
  { port: '5001', id: 'i1' },
  { port: '5002', id: 'i2' },
  { port: '5003', id: 'i3' },
];

const children = INSTANCES.map(({ port, id }) => {
  const child = spawn(process.execPath, ['server.js'], {
    env: { ...process.env, PORT: port, INSTANCE_ID: id },
    stdio: 'inherit',
  });
  console.log(`[SIM] Spawned instance ${id} on port ${port} (pid=${child.pid})`);
  return child;
});

process.on('SIGINT', () => {
  for (const c of children) c.kill('SIGINT');
  process.exit(0);
});
