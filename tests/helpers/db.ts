import mysql from 'mysql2/promise';

// Direct DB access for test fixtures and cleanup. docker-compose.yml publishes
// MariaDB on 8306 both locally and in CI, so tests can tidy up after themselves
// without exposing a reset endpoint on the site.
//
// MKPC_-prefixed rather than the bare DB_HOST / DB_USER names, because this module
// only ever issues DELETEs and those generic names are already in use for other
// databases (see the migration rule in CLAUDE.md).
//
// Sibling worktrees share one MariaDB container while each gets its own web port,
// and the cleanup scope is a name prefix rather than a checkout. The lounge specs and
// sweeps queue behind one server-wide lock (see LOUNGE_SPEC_LOCK) for that reason; the
// other fixtures are still cleaned up by whichever checkout sweeps first.
const config = {
  host: process.env.MKPC_DB_HOST || '127.0.0.1',
  port: Number(process.env.MKPC_DB_PORT || 8306),
  user: process.env.MKPC_DB_USER || 'mkpc_user',
  password: process.env.MKPC_DB_PASSWORD || 'mkpc_pwd',
  database: process.env.MKPC_DB_NAME || 'mkpc',
  multipleStatements: false,
};

// A fresh connection per call: cleanup runs a handful of times per file, and a
// pool would keep the Playwright process alive after the last test.
export async function sql(query: string, params: any[] = []): Promise<any> {
  const conn = await mysql.createConnection(config);
  try {
    // query() rather than execute(): prepared statements cannot expand an array
    // into an IN (?) list, which the cleanups use to delete a batch of ids.
    const [rows] = await conn.query(query, params);
    return rows;
  } finally {
    await conn.end();
  }
}

// Takes a MariaDB named lock on a connection of its own and keeps it until the returned
// release() is called. A spec holds the lock the server is meant to wait on, fires the
// requests, and checks nothing was written before letting go: the windows those locks close
// are milliseconds wide, so requests merely fired together would almost never land in one.
export async function holdLock(name: string, waitSeconds: number = 10): Promise<() => Promise<void>> {
  const conn = await mysql.createConnection(config);
  const [[row]]: any = await conn.query('SELECT GET_LOCK(?, ?) AS got', [name, waitSeconds]);
  if (Number(row.got) !== 1) {
    await conn.end();
    throw new Error('could not take the lock ' + name);
  }
  return async () => {
    await conn.query('SELECT RELEASE_LOCK(?)', [name]);
    await conn.end();
  };
}
