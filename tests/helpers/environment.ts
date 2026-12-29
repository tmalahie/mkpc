// The run these tests belong to, named by tests/throwaway/run.js. Without it there is no site
// address either: the tests only ever write to a site and a database made for them.
export const RUN = process.env.MKPC_E2E_RUN || '';
export const BASE_URL = (RUN && process.env.BASE_URL) || '';
