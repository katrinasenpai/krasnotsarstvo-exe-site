"""Take a consistent local snapshot of the live WAL database."""
import os
import sqlite3
import tempfile
from contextlib import closing
from datetime import datetime, timezone
from pathlib import Path


def snapshot(source, directory):
    # One verified copy per UTC day. Preserve previous snapshots for the event.
    final = directory / (datetime.now(timezone.utc).strftime('tree-%Y-%m-%d.sqlite'))
    with tempfile.NamedTemporaryFile(dir=directory, delete=False) as tmp:
        path = Path(tmp.name)
    try:
        with closing(sqlite3.connect(source.as_uri() + '?mode=ro', uri=True)) as src:
            with closing(sqlite3.connect(path)) as target:
                src.backup(target)
                target.execute('PRAGMA journal_mode=DELETE')
                if target.execute('PRAGMA quick_check').fetchall() != [('ok',)]:
                    raise RuntimeError('Tree snapshot did not pass integrity check')
                target.execute('SELECT id, version, status FROM balls LIMIT 0')
        os.replace(path, final)
    finally:
        path.unlink(missing_ok=True)


if __name__ == '__main__':
    snapshot(Path('/var/lib/krasnotsarstvo-tree/tree-2026.sqlite'),
             Path('/var/lib/krasnotsarstvo-tree-backups'))
