// A tiny local web server: the game, three.js, one dungeon and its progress. Only this computer can reach it.
import { createReadStream, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.bin': 'application/octet-stream' };
const FOLDERS = { game: fileURLToPath(new URL('../game', import.meta.url)), three: fileURLToPath(new URL('../vendor/three', import.meta.url)) };
const LIMIT = 256 * 1024, ORDERS = { '/save': 'save', '/won': 'won', '/again': 'again' };
const RULES = "default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; connect-src 'self'; img-src 'self' data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";

function fileFor(url) {
  let path;
  try { path = decodeURIComponent(url.split('?')[0]); } catch { return null; }
  const [, top, ...rest] = path.split('/');
  if (!Object.hasOwn(FOLDERS, top) || !rest.length || /[\\:\0]/.test(path)) return null;
  const file = resolve(join(FOLDERS[top], ...rest));
  try { return file.startsWith(FOLDERS[top] + sep) && statSync(file).isFile() ? file : null; } catch { return null; }
}

/** Read a small JSON message, or null. */
const readBody = req => new Promise(done => {
  const parts = [];
  let size = 0;
  req.on('data', d => { size += d.length; if (size <= LIMIT) parts.push(d); }).on('error', () => done(null)).on('end', () => { try { done(size > LIMIT ? null : JSON.parse(Buffer.concat(parts).toString('utf8'))); } catch { done(null); } });
});

/**
 * @param {{ session: object, port?: number }} options `session` as made by openSession
 * @returns {Promise<{ url: string, close: () => Promise<void> }>}
 */
export function startServer({ session, port = 5110 }) {
  const server = createServer(async (req, res) => {
    const reply = (status, headers = {}, body = '') => res.writeHead(status, { 'x-content-type-options': 'nosniff', 'cache-control': 'no-cache', 'content-security-policy': RULES, ...headers }).end(body);
    if (!/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(req.headers.host ?? '')) return reply(403);      // another site pointing its name at us
    if (req.method === 'POST' && Object.hasOwn(ORDERS, req.url)) {
      // only our own page may change anything: another site cannot send this content type, or this origin
      if (req.headers.origin !== `http://${req.headers.host}` || req.headers['content-type'] !== TYPES['.json']) return reply(403);
      const body = await readBody(req);
      return reply(body !== null && session[ORDERS[req.url]](body) ? 204 : 400);
    }
    if (req.method !== 'GET') return reply(405);
    if (req.url === '/') return reply(302, { location: '/game/index.html' });
    if (req.url === '/dungeon.json') return reply(200, { 'content-type': TYPES['.json'] }, JSON.stringify(session.dungeon));
    if (req.url === '/progress.json') return reply(200, { 'content-type': TYPES['.json'] }, JSON.stringify(session.progress()));
    const file = fileFor(req.url);
    if (!file) return reply(404);
    res.writeHead(200, { 'x-content-type-options': 'nosniff', 'cache-control': 'no-cache', 'content-security-policy': RULES, 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
    createReadStream(file).on('error', () => res.destroy()).pipe(res);
  });
  return new Promise((yes, no) => {
    server.once('error', no);
    server.listen(port, '127.0.0.1', () => yes({
      url: `http://127.0.0.1:${server.address().port}/`,
      close: () => new Promise(done => { server.close(() => done()); server.closeAllConnections(); }),
    }));
  });
}
