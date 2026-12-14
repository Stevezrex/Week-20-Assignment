import { open } from '../lib/store.mjs';
import { json, fail, body } from '../lib/http.mjs';
import { session, change, clean, stateOf, LAST } from '../lib/attempts.mjs';

export default async (req, context) => {
  const data = await body(req);
  if (!data) return fail('bad_request');
  const who = session(data.token);
  if (!who) return fail('signed_out', 401);
  const r = await change(open(context), who, data, (a) => {
    if (data.cp !== a.cp) return { stop: 'stale' };
    const answers = { ...a.answers, [a.cp]: { ...a.answers[a.cp], ...clean(a.cp, data.entries) } };
    return { ...a, answers, cp: data.advance === true ? Math.min(a.cp + 1, LAST) : a.cp, revision: a.revision + 1 };
  });
  if (r.response) return r.response;
  const a = r.attempt;
  if (data.advance === true) return json({ state: stateOf(a) });
  return json({ revision: a.revision });
};

export const config = { path: '/api/save', method: 'POST' };
