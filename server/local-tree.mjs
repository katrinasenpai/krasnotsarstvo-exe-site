import { randomBytes, createHash } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';

const endpoint = '/api/winter-tree';
const scenes = new Set(['hall','dragon','harbor','stakan','berega','most',
  'real-most','real-stakan','real-ohta','real-sloboda','real-okhtenka','real-rzevskaya']);
const digest = value => createHash('sha256').update(value).digest('hex');

// Local preview only. Keep the SQLite file outside Vite's static file tree.
export async function localTree(server) {
  const { DatabaseSync } = await import('node:sqlite');
  const directory = process.env.WINTER_TREE_DATA || join(process.env.LOCALAPPDATA || homedir(), 'Krasnotsarstvo', 'preview');
  mkdirSync(directory, {recursive:true});
  const db = new DatabaseSync(join(directory, 'tree-2026.sqlite'));
  db.exec(`PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL;
    CREATE TABLE IF NOT EXISTS balls (
      id INTEGER PRIMARY KEY AUTOINCREMENT, owner TEXT UNIQUE NOT NULL,
      scene TEXT NOT NULL, memory TEXT NOT NULL, version INTEGER NOT NULL DEFAULT 1
    )`);
  const all = db.prepare('SELECT id,scene,memory,version FROM balls ORDER BY id');
  const mine = db.prepare('SELECT id FROM balls WHERE owner=?');
  const insert = db.prepare('INSERT INTO balls(owner,scene,memory) VALUES(?,?,?) ON CONFLICT(owner) DO NOTHING');
  const update = db.prepare('UPDATE balls SET scene=?,memory=?,version=version+1 WHERE owner=? AND id=? AND version=?');
  const remove = db.prepare('DELETE FROM balls WHERE owner=? AND id=? AND version=?');
  server.httpServer?.once('close', () => db.close());

  server.middlewares.use(async (req, res, next) => {
    if (req.url.split('?')[0] !== endpoint) return next();
    const fail = status => { res.writeHead(status); res.end(); };
    const {host,origin,cookie} = req.headers;
    if (!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress)
        || !/^(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/.test(host)
        || (origin && origin !== 'http://' + host)
        || req.headers['x-winter-tree'] !== '1') return fail(403);
    res.setHeader('Cache-Control','private, no-store');
    let token = cookie?.match(/(?:^|;\s*)winter_owner=([a-f0-9]{64})(?:;|$)/)?.[1];
    if (!token) {
      if (req.method !== 'GET') return fail(401);
      token = randomBytes(32).toString('hex');
      res.setHeader('Set-Cookie', 'winter_owner=' + token + '; Path=' + endpoint + '; HttpOnly; SameSite=Strict; Max-Age=7776000');
    }
    const owner = digest(token);
    try {
      if (req.method !== 'GET') {
        if (!['POST','PUT','DELETE'].includes(req.method)) return fail(405);
        if (req.headers['content-type'] !== 'application/json') return fail(415);
        let body = '';
        req.setEncoding('utf8');
        for await (const part of req) {
          body += part;
          if (body.length > 2048) return fail(413);
        }
        let data;
        try { data = JSON.parse(body); } catch { return fail(400); }
        const {id, version, scene, memory} = data ?? {};
        if (req.method !== 'POST' && (!Number.isSafeInteger(id) || !Number.isSafeInteger(version))) return fail(400);
        if (req.method !== 'DELETE' && (!scenes.has(scene) || typeof memory !== 'string' ||
            !memory.trim() || memory.length > 140 || memory.includes('\0'))) return fail(400);
        const result = req.method === 'DELETE' ? remove.run(owner,id,version)
          : req.method === 'POST' ? insert.run(owner,scene,memory.trim())
          : update.run(scene,memory.trim(),owner,id,version);
        if (!result.changes) return fail(409);
      }
      const json = JSON.stringify({balls:all.all(), own:mine.get(owner)?.id ?? null});
      const tag = '"' + digest(json) + '"';
      res.setHeader('ETag', tag);
      if (req.method === 'GET' && req.headers['if-none-match'] === tag) return fail(304);
      res.setHeader('Content-Type','application/json; charset=utf-8');
      res.end(json);
    } catch {
      fail(500);
    }
  });
}
