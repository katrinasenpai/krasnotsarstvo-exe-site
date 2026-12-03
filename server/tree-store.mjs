import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

export async function openTreeStore(directory) {
  const { DatabaseSync } = await import('node:sqlite');
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(join(directory, 'tree-2026.sqlite'));
  db.exec(`PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL;
    CREATE TABLE IF NOT EXISTS balls (
      id INTEGER PRIMARY KEY AUTOINCREMENT, owner TEXT UNIQUE NOT NULL,
      scene TEXT NOT NULL, memory TEXT NOT NULL, version INTEGER NOT NULL DEFAULT 1
    );`);
  if (!db.prepare('PRAGMA table_info(balls)').all().some(column => column.name === 'status')) {
    db.exec("ALTER TABLE balls ADD COLUMN status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected'))");
  }
  const published = db.prepare("SELECT id,scene,memory,version FROM balls WHERE status='approved' ORDER BY id");
  const own = db.prepare('SELECT id,scene,memory,version,status FROM balls WHERE owner=?');
  const insert = db.prepare('INSERT INTO balls(owner,scene,memory) VALUES(?,?,?) ON CONFLICT(owner) DO NOTHING');
  const update = db.prepare("UPDATE balls SET scene=?,memory=?,status='pending',version=version+1 WHERE owner=? AND id=? AND version=?");
  const remove = db.prepare('DELETE FROM balls WHERE owner=? AND id=? AND version=?');
  const queue = db.prepare("SELECT id,scene,memory,version FROM balls WHERE status='pending' ORDER BY id");
  const decide = db.prepare("UPDATE balls SET status=?,version=version+1 WHERE id=? AND version=? AND status='pending'");
  return { published, own, insert, update, remove, queue, decide, close: () => db.close() };
}
