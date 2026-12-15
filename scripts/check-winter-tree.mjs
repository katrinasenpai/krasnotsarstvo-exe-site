import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtempSync, rmdirSync, unlinkSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { openTreeStore } from '../server/tree-store.mjs';
import { startTreeAdmin } from '../server/tree-admin.mjs';
import { publicTree, opensAt } from '../server/local-tree.mjs';

const directory = mkdtempSync(join(tmpdir(), 'krasnotsarstvo-tree-test-'));
const database = join(directory, 'tree-2026.sqlite');
const previous = new DatabaseSync(database);
previous.exec(`CREATE TABLE balls(
  id INTEGER PRIMARY KEY AUTOINCREMENT, owner TEXT UNIQUE NOT NULL, scene TEXT NOT NULL,
  memory TEXT NOT NULL, version INTEGER NOT NULL DEFAULT 1, status TEXT NOT NULL DEFAULT 'pending'
);
INSERT INTO balls(owner,scene,memory,status) VALUES
  ('old1','hall','Old private text','pending'), ('old2','hall','Hidden text','rejected'),
  ('old3','hall','Previously published','approved');`);
previous.close();

const store = await openTreeStore(directory);
const admin = await startTreeAdmin(store, 0, new URL('../server/tree-review.html',import.meta.url));
const adminOrigin = 'http://127.0.0.1:' + admin.address().port;
let time = opensAt - 1;
const handle = publicTree(store, { allowedOrigins: host => host === origin, now: () => time });
const publicServer = createServer((req,res) => handle(req,res,() => res.writeHead(404).end()));
publicServer.listen(0,'127.0.0.1');
await once(publicServer,'listening');
const origin = 'http://127.0.0.1:' + publicServer.address().port;
const visit = (method='GET', cookie='', data, tag='') => fetch(origin+'/api/winter-tree', {
  method, headers: {origin, cookie, 'If-None-Match':tag, 'X-Winter-Tree':'1', 'Content-Type':'application/json'},
  body:JSON.stringify(data),
});
const manage = (ball, source=adminOrigin) => fetch(adminOrigin+'/balls', {
  method:ball?'DELETE':'GET', headers:{origin:source,'X-Tree-Review':'1','Content-Type':'application/json'},
  body:JSON.stringify(ball),
});
const cookie = async () => (await visit()).headers.get('set-cookie').split(';')[0];

try {
  assert.equal((await (await visit()).json()).closed,true);
  assert.equal((await visit('POST')).status,423);
  time = opensAt;
  const owner = await cookie(), guest = await cookie();
  assert.notEqual(owner,guest);
  const original = await (await visit()).json();
  assert.deepEqual(original.balls.map(b=>b.memory),['Previously published']);
  assert.equal(original.balls[0].signature,'');
  const entry = {scene:'real-rzevskaya',memory:'Первый снег',signature:'Северный ветер'};
  for (const signature of [false,'а'.repeat(41),'две\nстроки']) {
    assert.equal((await visit('POST',owner,{...entry,signature})).status,400);
  }
  const created = await (await visit('POST',owner,entry)).json();
  assert.equal(created.own.status,'approved');
  assert.equal(created.own.signature,entry.signature);
  assert.equal(created.balls.at(-1).signature,entry.signature);
  const publicView = await visit('GET',guest);
  assert.equal((await publicView.json()).balls.at(-1).memory,entry.memory);
  assert.equal((await visit('DELETE',guest,created.own)).status,409);
  assert.equal((await visit('POST',owner,entry)).status,409);
  assert.equal((await visit('PUT',guest,created.own)).status,409);
  const edited = await (await visit('PUT',owner,{...created.own, memory:'Ещё один снегопад',signature:' Оля ✨ '})).json();
  assert.equal(edited.own.signature,'Оля ✨');
  const after = await visit('GET',guest,undefined,publicView.headers.get('etag'));
  assert.equal(after.status,200);
  assert.equal((await after.json()).balls.at(-1).memory,edited.own.memory);
  assert.equal((await fetch(origin+'/balls')).status,404);
  assert.equal((await manage(edited.own,origin)).status,403);
  assert.equal((await manage(created.own)).status,409);
  const listed = await (await manage()).json();
  assert.equal(listed.length,2);
  assert.equal(listed.at(-1).signature,'Оля ✨');
  assert.equal(listed.at(-1).version,edited.own.version);
  assert.ok(!('owner' in listed.at(-1)));
  assert.equal((await manage(edited.own)).status,200);
  assert.equal((await manage(edited.own)).status,409);
  assert.equal((await (await visit('GET',owner)).json()).own,null);
  assert.deepEqual((await (await visit('GET',guest)).json()).balls,original.balls);
  const next = await (await visit('POST',guest,entry)).json();
  assert.equal((await visit('DELETE',guest,next.own)).status,200);
  const members = 300;
  for (let i=1;i<=members;i++) {
    const user = await cookie();
    const posted = await visit('POST',user,{...entry,memory:'Послание '+i,signature:'Читатель '+i});
    assert.equal(posted.status,200);
    await posted.arrayBuffer();
  }
  const full = await visit('GET',owner);
  const data = await full.json();
  assert.equal(data.own,null);
  assert.equal(data.balls.length,members+1);
  assert.equal(data.balls.at(-1).signature,'Читатель 300');
  const etag=full.headers.get('etag');
  assert.equal((await visit('GET',owner,undefined,etag)).status,304);
  assert.equal((await manage(data.balls[200])).status,200);
  const changed=await visit('GET',owner,undefined,etag);
  assert.equal(changed.status,200);
  const remaining=await changed.json();
  assert.equal(remaining.balls.length,members);
  assert.equal(remaining.balls.some(ball=>ball.id===data.balls[200].id),false);
  console.log('Tree checks passed: migration, signatures, ownership, 301 published balls, cache and removal.');
} finally {
  publicServer.close();
  admin.close();
  store.close();
  unlinkSync(database);
  rmdirSync(directory);
}
