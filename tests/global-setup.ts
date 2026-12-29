import { FullConfig, request } from '@playwright/test';
import globalCleanup from './global-cleanup';
import { sql } from './helpers/db';
import { RUN, BASE_URL } from './helpers/environment';
import { stashLoungeSettings, ensureLoungeBasics } from './helpers/lounge';

// The tests write to the site and to the database without any precaution, so both must be the
// throwaway ones of this run. Every connection checks the database (see helpers/db.ts); the site
// answers with the name of its run, through a file that only its container serves.
async function assertThrowaway() {
  if (!RUN || !BASE_URL)
    throw new Error('The tests need a site and a database of their own. Run them with: npm test -- [playwright arguments]');
  await sql('SELECT 1');
  const context = await request.newContext();
  try {
    const res = await context.get(BASE_URL + '/mkpc-e2e-run');
    if (!res.ok() || (await res.text()).trim() !== RUN)
      throw new Error(BASE_URL + ' is not the throwaway site of this run, refusing to use it. Run the tests with: npm test');
  } finally {
    await context.dispose();
  }
}

// The snapshot has to be taken before the sweep, because the sweep is what empties the table.
export default async function globalSetup(config: FullConfig) {
  await assertThrowaway();
  await stashLoungeSettings();
  await ensureLoungeBasics();
  await globalCleanup(config);
}
