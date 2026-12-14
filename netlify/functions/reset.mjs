import { open } from '../lib/store.mjs';
import { json, fail, body } from '../lib/http.mjs';
import { session, change, stateOf } from '../lib/attempts.mjs';

export default async (req, context) => {
  const data = await body(req);
  if (!data) return fail('bad_request');
  const who = session(data.token);
  if (!who) return fail('signed_out', 401);
  const r = await change(open(context), who, data, (a) => (a.resetUsed
    ? { stop: 'reset_used' }
    : { ...a, resetUsed: true, answers: {}, cp: 1, revision: a.revision + 1 }));
  if (r.response) return r.response;
  return json({ state: stateOf(r.attempt) });
};

export const config = { path: '/api/reset', method: 'POST' };
