import { open } from '../lib/store.mjs';
import { json, fail, body } from '../lib/http.mjs';
import { session, change, clean, finalise, attemptsOf, key } from '../lib/attempts.mjs';

export default async (req, context) => {
  const data = await body(req);
  if (!data) return fail('bad_request');
  const who = session(data.token);
  if (!who) return fail('signed_out', 401);
  const store = open(context);
  const source = data.source === 'logout' ? 'logout' : 'submit';
  const r = await change(store, who, data, (a) => {
    const answers = data.cp === a.cp ? { ...a.answers, [a.cp]: { ...a.answers[a.cp], ...clean(a.cp, data.entries) } } : a.answers;
    return finalise({ ...a, answers }, source);
  });
  if (r.response) {
    const prior = await store.get(key(who.l, Number(data.n) || 0), { type: 'json' });
    if (prior?.status !== 'submitted' || prior.session !== who.s) return r.response;
  }
  return json({ done: true, used: (await attemptsOf(store, who.l)).length });
};

export const config = { path: '/api/submit', method: 'POST' };
