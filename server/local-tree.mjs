import { randomBytes, createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { startModeration } from './tree-admin.mjs';
import { openTreeStore } from './tree-store.mjs';
import { join } from 'node:path';
import { homedir } from 'node:os';

const endpoint = '/api/winter-tree';
const scenes = new Set(['hall','dragon','harbor','stakan','berega','most',
  'real-most','real-stakan','real-ohta','real-sloboda','real-okhtenka','real-rzevskaya']);
const digest = value => createHash('sha256').update(value).digest('hex');

export const opensAt = Date.parse(JSON.parse(readFileSync(new URL('../src/data/winterEvent.json', import.meta.url),'utf8')).opensAt);

export function publicTree(store, { allowedOrigins, secure = false, now = Date.now }) {
  return async (req, res, next) => {
    if (req.url.split('?')[0] !== endpoint) return next();
    const fail = status => { res.writeHead(status); res.end(); };
    const {host,origin,cookie} = req.headers;
    const expected = (secure ? 'https://' : 'http://') + host;
    if (!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress)
        || !allowedOrigins(expected)
        || (origin && origin !== expected)
        || req.headers['x-winter-tree'] !== '1') return fail(403);
    res.setHeader('Cache-Control','private, no-store');
    if (now() < opensAt) {
      res.setHeader('Content-Type','application/json; charset=utf-8');
      res.statusCode = req.method === 'GET' ? 200 : 423;
      return res.end(JSON.stringify({closed:true,opensAt}));
    }
    let token = cookie?.match(/(?:^|;\s*)winter_owner=([a-f0-9]{64})(?:;|$)/)?.[1];
    if (!token) {
      if (req.method !== 'GET') return fail(401);
      token = randomBytes(32).toString('hex');
      res.setHeader('Set-Cookie', 'winter_owner=' + token + '; Path=' + endpoint + '; HttpOnly; SameSite=Strict; Max-Age=7776000' + (secure ? '; Secure' : ''));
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
        const result = req.method === 'DELETE' ? store.remove.run(owner,id,version)
          : req.method === 'POST' ? store.insert.run(owner,scene,memory.trim())
          : store.update.run(scene,memory.trim(),owner,id,version);
        if (!result.changes) return fail(409);
      }
      const json = JSON.stringify({balls:store.published.all(), own:store.own.get(owner) ?? null});
      const tag = '"' + digest(json) + '"';
      res.setHeader('ETag', tag);
      // Compressed responses may come back with a weak validator from Nginx.
      if (req.method === 'GET' && req.headers['if-none-match']?.split(',').some(value => {
        const candidate = value.trim();
        return candidate === '*' || candidate === tag || candidate === 'W/' + tag;
      })) return fail(304);
      res.setHeader('Content-Type','application/json; charset=utf-8');
      res.end(json);
    } catch {
      fail(500);
    }
  };
}

export async function startTree({directory,adminPort,allowedOrigins,secure=false,now}) {
  const store = await openTreeStore(directory);
  let admin;
  try {
    admin = await startModeration(store,adminPort,new URL('./tree-review.html',import.meta.url));
  } catch (error) {
    store.close();
    throw error;
  }
  return {
    handle:publicTree(store,{allowedOrigins,secure,now}),
    close:() => { admin.close(); store.close(); },
  };
}

export async function localTree(server) {
  const tree = await startTree({
    directory: process.env.WINTER_TREE_DATA || join(process.env.LOCALAPPDATA || homedir(),'Krasnotsarstvo','preview'),
    adminPort: Number(process.env.WINTER_TREE_ADMIN_PORT || 5186),
    allowedOrigins: origin => /^http:\/\/(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/.test(origin),
  });
  server.middlewares.use(tree.handle);
  server.httpServer?.once('close',tree.close);
}
