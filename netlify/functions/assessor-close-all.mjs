import { open, update } from '../lib/store.mjs';
import { json, fail, body } from '../lib/http.mjs';
import { signedIn } from '../lib/assessor.mjs';
import { finalise } from '../lib/attempts.mjs';

export default async (req, context) => {
  if (!(await body(req))) return fail('bad_request');
  if (!signedIn(req)) return fail('signed_out', 401);
  const store = open(context);
  const { blobs } = await store.list({ prefix: 'attempt/' });
  let closed = 0;
  for (let i = 0; i < blobs.length; i += 12) {
    await Promise.all(blobs.slice(i, i + 12).map(async (b) => {
      const r = await update(store, b.key, (a) => (a.status === 'open' ? finalise(a, 'assessor') : { stop: 'closed' }));
      if (!r.stopped && !r.missing) closed += 1;
    }));
  }
  return json({ closed });
};

export const config = { path: '/api/assessor-close-all', method: 'POST' };
