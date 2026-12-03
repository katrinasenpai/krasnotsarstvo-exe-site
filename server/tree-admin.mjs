import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';

export function startModeration(store, port, page) {
  const html = readFileSync(page);
  const admin = createServer(async (req,res) => {
    const finish = (status, body = '') => { res.writeHead(status); res.end(body); };
    const host = '127.0.0.1:' + admin.address().port;
    res.setHeader('Cache-Control','no-store');
    res.setHeader('X-Frame-Options','DENY');
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
    if (req.headers.host !== host || (req.headers.origin && req.headers.origin !== 'http://' + host)) return finish(403);
    if (req.url === '/' && req.method === 'GET') {
      res.setHeader('Content-Type','text/html; charset=utf-8');
      return finish(200,html);
    }
    if (req.url !== '/queue' || req.headers['x-tree-review'] !== '1') return finish(404);
    try {
      if (req.method === 'POST') {
        if (req.headers.origin !== 'http://'+host || req.headers['content-type'] !== 'application/json') return finish(403);
        let body = '';
        for await (const part of req) {
          body += part;
          if (body.length > 500) return finish(413);
        }
        let data;
        try { data = JSON.parse(body); } catch { return finish(400); }
        const {id,version,status} = data ?? {};
        if (!Number.isSafeInteger(id) || !Number.isSafeInteger(version) || !['approved','rejected'].includes(status)) return finish(400);
        if (!store.decide.run(status,id,version).changes) return finish(409);
      } else if (req.method !== 'GET') return finish(405);
      res.setHeader('Content-Type','application/json; charset=utf-8');
      finish(200,JSON.stringify(store.queue.all()));
    } catch { finish(500); }
  });
  return new Promise((resolve,reject) => {
    admin.once('error',reject);
    admin.listen(port,'127.0.0.1',() => resolve(admin));
  });
}
