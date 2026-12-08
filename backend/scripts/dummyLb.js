/**
 * DummyLB — Round-robin HTTP proxy on port 5000 across backend instances 5001-5003
 * Owner: A08 | Used by: node scripts/dummyLb.js
 */
const http = require('http');

const TARGETS = [
  { host: '127.0.0.1', port: 5001, id: 'i1' },
  { host: '127.0.0.1', port: 5002, id: 'i2' },
  { host: '127.0.0.1', port: 5003, id: 'i3' },
];
let idx = 0;

const server = http.createServer((req, res) => {
  const target = TARGETS[idx++ % TARGETS.length];
  console.log(`[LB-DUMMY] -> ${target.id} ${req.method} ${req.url}`);
  const proxy = http.request(
    { host: target.host, port: target.port, path: req.url, method: req.method, headers: req.headers },
    (up) => {
      res.writeHead(up.statusCode, up.headers);
      up.pipe(res);
    }
  );
  proxy.on('error', (err) => {
    res.writeHead(502, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ success: false, message: `Upstream ${target.id} unavailable: ${err.message}` }));
  });
  req.pipe(proxy);
});

const port = Number(process.env.LB_PORT) || 5000;
server.listen(port, () => console.log(`[LB-DUMMY] Listening on http://localhost:${port}`));
