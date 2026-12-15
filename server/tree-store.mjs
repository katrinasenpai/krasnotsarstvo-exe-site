import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

export async function openTreeStore(directory) {
  const { DatabaseSync } = await import('node:sqlite');
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(join(directory, 'tree-2026.sqlite'));
  db.exec(`PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL;
    CREATE TABLE IF NOT EXISTS balls (
      id INTEGER PRIMARY KEY AUTOINCREMENT, owner TEXT UNIQUE NOT NULL,
      scene TEXT NOT NULL, memory TEXT NOT NULL, signature TEXT NOT NULL DEFAULT '', version INTEGER NOT NULL DEFAULT 1,
      status TEXT NOT NULL DEFAULT 'approved' CHECK(status IN ('pending','approved','rejected'))
    );`);
  if (!db.prepare('PRAGMA table_info(balls)').all().some(column => column.name === 'status')) {
    db.exec("ALTER TABLE balls ADD COLUMN status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected'))");
  }
  if (!db.prepare('PRAGMA table_info(balls)').all().some(column => column.name === 'signature')) {
    db.exec("ALTER TABLE balls ADD COLUMN signature TEXT NOT NULL DEFAULT ''");
  }
  const published = db.prepare("SELECT id,scene,memory,signature,version FROM balls WHERE status='approved' ORDER BY id");
  const own = db.prepare('SELECT id,scene,memory,signature,version,status FROM balls WHERE owner=?');
  // Detect both writes on this connection and commits from another SQLite connection.
  const revision = db.prepare("SELECT total_changes() || ':' || data_version AS key FROM pragma_data_version");
  // Explicit status also works with older databases whose default was pending.
  // Do not publish previously private entries unless their author submits a new revision.
  const insert = db.prepare("INSERT INTO balls(owner,scene,memory,signature,status) VALUES(?,?,?,?,'approved') ON CONFLICT(owner) DO NOTHING");
  const update = db.prepare("UPDATE balls SET scene=?,memory=?,signature=?,status='approved',version=version+1 WHERE owner=? AND id=? AND version=?");
  const remove = db.prepare('DELETE FROM balls WHERE owner=? AND id=? AND version=?');
  const adminRemove = db.prepare("DELETE FROM balls WHERE id=? AND version=? AND status='approved'");
  return { published, own, revision, insert, update, remove, adminRemove, close: () => db.close() };
}
