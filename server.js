'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { createAiImageHandler } = require('./ai-image-pilot-server');
const { createMaterialHandler } = require('./material-extract-server');

const DEFAULT_HOST = '127.0.0.1';
const DEFAULT_PRODUCTION_HOST = '0.0.0.0';
const DEFAULT_PORT = 8000;
const REQUEST_TIMEOUT_MS = 15000;
const CONTENT_TYPES = Object.freeze({
  '.css':'text/css; charset=utf-8', '.html':'text/html; charset=utf-8',
  '.js':'text/javascript; charset=utf-8', '.json':'application/json; charset=utf-8',
  '.jpg':'image/jpeg', '.jpeg':'image/jpeg', '.png':'image/png', '.svg':'image/svg+xml'
});

function resolveCliBinding(env = process.env) {
  const host = env && typeof env.HOST === 'string' && env.HOST.trim() ? env.HOST.trim() : DEFAULT_PRODUCTION_HOST;
  const value = env && env.PORT;
  const number = typeof value === 'string' && /^[1-9][0-9]*$/.test(value.trim()) ? Number(value.trim()) : DEFAULT_PORT;
  return { host, port: Number.isInteger(number) && number >= 1 && number <= 65535 ? number : DEFAULT_PORT };
}

function safeStaticPath(rootDir, requestPath) {
  let decoded;
  try { decoded = decodeURIComponent(requestPath); } catch (_) { return null; }
  const relative = decoded === '/' ? 'index.html' : decoded.split('/').filter(Boolean).join('/');
  const root = path.resolve(rootDir);
  const target = path.resolve(root, relative);
  const fromRoot = path.relative(root, target);
  return fromRoot.startsWith('..') || path.isAbsolute(fromRoot) ? null : target;
}

function frontendAssetPaths(rootDir) {
  let html = '';
  try { html = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8'); } catch (_) { return new Set(['index.html']); }
  const assets = new Set(['index.html']);
  const pattern = /(?:src|href)=["']([^"']+)["']/gi;
  let match;
  while ((match = pattern.exec(html))) {
    const value = match[1].split('?')[0];
    if (value && !/^[a-z][a-z0-9+.-]*:/i.test(value) && !value.startsWith('//') && !value.startsWith('#'))
      assets.add(value.split('/').filter(Boolean).join('/'));
  }
  return assets;
}

function createAppServer(options = {}) {
  const root = path.resolve(options.rootDir || __dirname);
  const allowed = frontendAssetPaths(root);
  const materialHandler = createMaterialHandler(options.env || process.env, options.fetcher || fetch);
  const aiImageHandler = createAiImageHandler(options.env || process.env, options.fetcher || fetch);
  const host = options.host || DEFAULT_HOST;
  const port = options.port === undefined ? DEFAULT_PORT : options.port;
  const server = http.createServer(async (request, response) => {
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    response.setHeader('X-Frame-Options', 'DENY');
    function finish(status, message) { response.writeHead(status, { 'Content-Type':'text/plain; charset=utf-8' }); response.end(request.method === 'HEAD' ? undefined : message); }
    if (await materialHandler(request, response, String(request.url || '').split('?')[0])) return;
    if (await aiImageHandler(request, response, String(request.url || '').split('?')[0])) return;
    if (!['GET', 'HEAD'].includes(request.method)) {
      response.setHeader('Allow', 'GET, HEAD'); finish(405, 'Method not allowed'); return;
    }
    const raw = String(request.url || '').split('?')[0];
    const target = safeStaticPath(root, raw);
    if (!target) { finish(403, 'Forbidden'); return; }
    const relative = path.relative(root, target).split(path.sep).join('/');
    if (!allowed.has(relative)) { finish(404, 'Not found'); return; }
    try {
      const real = await fs.promises.realpath(target);
      const actual = path.relative(await fs.promises.realpath(root), real);
      if (actual.startsWith('..') || path.isAbsolute(actual)) { finish(403, 'Forbidden'); return; }
      const bytes = await fs.promises.readFile(real);
      response.writeHead(200, { 'Content-Type': CONTENT_TYPES[path.extname(target).toLowerCase()] || 'application/octet-stream', 'Content-Length': bytes.length });
      response.end(request.method === 'HEAD' ? undefined : bytes);
    } catch (_) { finish(404, 'Not found'); }
  });
  server.requestTimeout = REQUEST_TIMEOUT_MS;
  return {
    server,
    start() {
      return new Promise((resolve, reject) => {
        server.once('error', reject);
        server.listen(port, host, () => { server.removeListener('error', reject); resolve(server.address()); });
      });
    },
    close() { return new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve())); }
  };
}

function startServer(options) {
  const app = createAppServer(options);
  return app.start().then(() => app);
}

function installGracefulShutdown(app, processImpl = process) {
  let closing = false;
  const shutdown = () => {
    if (closing) return;
    closing = true;
    Promise.resolve(app.close()).catch(() => {}).finally(() => { processImpl.exitCode = 0; });
  };
  processImpl.once('SIGINT', shutdown);
  processImpl.once('SIGTERM', shutdown);
  return shutdown;
}

module.exports = { DEFAULT_HOST, DEFAULT_PRODUCTION_HOST, DEFAULT_PORT, resolveCliBinding, safeStaticPath, frontendAssetPaths, createAppServer, startServer, installGracefulShutdown };

if (require.main === module) {
  const binding = resolveCliBinding(process.env);
  startServer(binding).then(app => {
    installGracefulShutdown(app);
    process.stdout.write('Amazon Workbench server running at http://' + binding.host + ':' + binding.port + '\n');
  }).catch(() => { process.stderr.write('Amazon Workbench server failed to start.\n'); process.exitCode = 1; });
}
