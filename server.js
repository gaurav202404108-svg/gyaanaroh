import http from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID, timingSafeEqual } from 'node:crypto';

const root = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT || 8080);
const adminToken = process.env.ADMIN_TOKEN || '';
const enquiriesEnabled = process.env.RENDER
  ? process.env.ENQUIRIES_ENABLED === 'true' && process.env.DURABLE_STORAGE_CONFIRMED === 'true' &&
    Boolean(process.env.DB_PATH) && adminToken.length >= 24
  : process.env.ENQUIRIES_ENABLED !== 'false';
const allowedOrigin = process.env.SITE_ORIGIN || '';
const dbPath = process.env.DB_PATH || path.join(root, 'data', 'enquiries.sqlite');
if (dbPath !== ':memory:') mkdirSync(path.dirname(dbPath), { recursive: true });
const db = new DatabaseSync(dbPath);
db.exec(`PRAGMA journal_mode=WAL;
  CREATE TABLE IF NOT EXISTS enquiries (
    id TEXT PRIMARY KEY, name TEXT NOT NULL, phone TEXT NOT NULL,
    city TEXT NOT NULL, course TEXT NOT NULL, status TEXT NOT NULL,
    created_at TEXT NOT NULL
  )`);
const insert = db.prepare('INSERT INTO enquiries VALUES (?, ?, ?, ?, ?, ?, ?)');
const list = db.prepare('SELECT * FROM enquiries ORDER BY created_at DESC LIMIT 1000');
const update = db.prepare('UPDATE enquiries SET status = ? WHERE id = ?');
const remove = db.prepare('DELETE FROM enquiries WHERE id = ?');
const assets = new Map([['/', ['index.html','text/html']], ['/index.html',['index.html','text/html']],
  ['/style.css',['style.css','text/css']], ['/app.js',['app.js','text/javascript']],
  ['/gyaanaroh-logo.png',['gyaanaroh-logo.png','image/png']], ['/config.js',['config.js','text/javascript']],
  ['/admin',['admin.html','text/html']], ['/admin.js',['admin.js','text/javascript']],
  ['/finder.js',['finder.js','text/javascript']],
  ...['campus','dehradun','delhi','bengaluru'].map(name => ['/' + name + '.jpg', [name + '.jpg', 'image/jpeg']])]);
const assetCache = new Map();
function serveAsset(res, file, type) {
  let asset = assetCache.get(file);
  if (!asset) {
    const fullPath = path.join(root, file);
    const content = readFileSync(fullPath);
    const etag = '"' + statSync(fullPath).mtimeMs.toString(36) + '-' + content.length.toString(36) + '"';
    asset = { content, etag }; assetCache.set(file, asset);
  }
  res.writeHead(200, { 'Content-Type': type, ETag: asset.etag,
    'Cache-Control': type.startsWith('image/') ? 'public, max-age=86400' : 'no-cache' });
  res.end(asset.content);
}
const attempts = new Map();
function authorized(value) {
  if (adminToken.length < 24) return false;
  const expected = Buffer.from('Bearer ' + adminToken), actual = Buffer.from(value || '');
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}
function reply(res, code, data) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
}
async function readBody(req) {
  let data = '';
  for await (const chunk of req) {
    data += chunk;
    if (data.length > 8192) throw new Error('Invalid body');
  }
  return JSON.parse(data);
}
function limited(ip) {
  const now = Date.now();
  for (const [key, value] of attempts) if (value.until < now) attempts.delete(key);
  if (attempts.size > 10000) return true;
  const entry = attempts.get(ip) || { count: 0, until: now + 600000 };
  entry.count++; attempts.set(ip, entry);
  return entry.count > 10;
}
export const server = http.createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Frame-Options', 'DENY');
  try {
    const url = new URL(req.url, 'http://localhost');
    const origin = req.headers.origin;
    const sameOrigin = origin && (origin === `http://${req.headers.host}` ||
      (process.env.RENDER === 'true' && origin === `https://${req.headers.host}`));
    if (origin && !sameOrigin && origin !== allowedOrigin) return reply(res, 403, { error: 'Origin not allowed' });
    if (origin && (sameOrigin || origin === allowedOrigin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
    }
    if (req.method === 'OPTIONS') {
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      res.writeHead(204); return res.end();
    }
    if (req.method === 'GET' && url.pathname === '/api/health') return reply(res, 200, { ok: true, enquiriesEnabled });
    if (req.method === 'POST' && url.pathname === '/api/enquiries') {
      if (!enquiriesEnabled) return reply(res, 503, { error: 'Online enquiries are temporarily unavailable. Please call the consultancy.' });
      if (limited(req.socket.remoteAddress)) return reply(res, 429, { error: 'Too many requests. Try later.' });
      if (!req.headers['content-type']?.startsWith('application/json')) return reply(res, 415, { error: 'JSON required' });
      const data = await readBody(req);
      const name = typeof data.name === 'string' ? data.name.trim() : '';
      const phone = typeof data.phone === 'string' ? data.phone.trim() : '';
      const course = typeof data.course === 'string' ? data.course.trim() : '';
      if (name.length < 2 || name.length > 80 || !/^\+?[0-9 ()-]{8,20}$/.test(phone) ||
          phone.replace(/\D/g, '').length < 10 || course.length < 2 || course.length > 120 ||
          !['Dehradun','Delhi','Bengaluru','Not sure'].includes(data.city) || data.consent !== true)
        return reply(res, 400, { error: 'Please provide valid details and consent.' });
      const id = randomUUID();
      insert.run(id, name, phone, data.city, course, 'new', new Date().toISOString());
      return reply(res, 201, { id });
    }
    if (url.pathname.startsWith('/api/admin/')) {
      if (!authorized(req.headers.authorization)) return reply(res, 401, { error: 'Unauthorized' });
      if (req.method === 'GET' && url.pathname === '/api/admin/enquiries') return reply(res, 200, { enquiries: list.all() });
      const match = url.pathname.match(/^\/api\/admin\/enquiries\/([a-f0-9-]{36})$/);
      if (match && req.method === 'PATCH') {
        const data = await readBody(req);
        if (!['new','contacted','closed'].includes(data.status)) return reply(res, 400, { error: 'Invalid status' });
        return reply(res, update.run(data.status, match[1]).changes ? 200 : 404, { ok: true });
      }
      if (match && req.method === 'DELETE') return reply(res, remove.run(match[1]).changes ? 200 : 404, { ok: true });
    }
    if (req.method === 'GET' && assets.has(url.pathname)) {
      const [file, type] = assets.get(url.pathname);
      return serveAsset(res, file, type);
    }
    return reply(res, 404, { error: 'Not found' });
  } catch { if (!res.headersSent) return reply(res, 400, { error: 'Invalid request' }); res.end(); }
});
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  server.listen(port, () => console.log(`GYAANAROH listening on port ${port}`));
}
