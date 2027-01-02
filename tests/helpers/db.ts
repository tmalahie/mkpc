import mysql from 'mysql2/promise';
import { RUN } from './environment';

// Direct access to the database of the run, for test fixtures and assertions.
const config = {
  host: process.env.MKPC_DB_HOST,
  port: Number(process.env.MKPC_DB_PORT),
  user: process.env.MKPC_DB_USER,
  password: process.env.MKPC_DB_PASSWORD,
  database: process.env.MKPC_DB_NAME,
  multipleStatements: false,
};

// The server must bear the name of the run, which tests/throwaway/compose.yml gives it. It is
// not in the data, so importing or copying a database cannot make it pass for a throwaway one.
async function connect() {
  if (!RUN) throw new Error('The tests have no database of their own. Run them with: npm test');
  const conn = await mysql.createConnection(config);
  const [[server]]: any = await conn.query('SELECT @@hostname AS name');
  if (server.name !== RUN) {
    await conn.end();
    throw new Error(`The database on ${config.host}:${config.port} is not the throwaway one of this run, refusing to use it. Run the tests with: npm test`);
  }
  return conn;
}

// A fresh connection per call: a pool would keep the Playwright process alive after
// the last test.
export async function sql(query: string, params: any[] = []): Promise<any> {
  const conn = await connect();
  try {
    // query() rather than execute(): prepared statements cannot expand an array
    // into an IN (?) list, which the helpers use to select a batch of ids.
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
  const conn = await connect();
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
