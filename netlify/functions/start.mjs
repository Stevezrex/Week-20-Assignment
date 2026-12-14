import { open, create, update } from '../lib/store.mjs';
import { json, fail, body, sign, id } from '../lib/http.mjs';
import { findLearner, checkIdentity } from '../lib/identity.mjs';
import { attemptsOf, session, stateOf, key, MAX_ATTEMPTS } from '../lib/attempts.mjs';

const TTL = 7 * 24 * 3600;
const first = (name) => name.split(/[\s,]+/).filter(Boolean)[0];

export default async (req, context) => {
  const data = await body(req);
  if (!data) return fail('bad_request');
  const store = open(context);

  if (data.action === 'signin') {
    const who = checkIdentity(data.name, data.email);
    if (!who) return fail('invalid_identity');
    const found = await findLearner(store, who);
    if (found.refused) return fail('mismatch', 409);
    const { learner } = found;
    const rows = await attemptsOf(store, learner.id);
    let openRow = rows.find((a) => a.status === 'open');
    if (!openRow && rows.length >= MAX_ATTEMPTS) return fail('used_up', 403);
    const sid = id(9);
    if (openRow) openRow = (await update(store, key(learner.id, openRow.n), (a) => (a.status === 'open' ? { ...a, session: sid } : { stop: 'closed' }))).data;
    return json({
      token: sign('learner', { l: learner.id, s: sid, f: first(learner.name) }, TTL),
      first: first(learner.name), used: rows.length,
      open: openRow && openRow.status === 'open' ? stateOf(openRow) : null,
    });
  }

  const who = session(data.token);
  if (!who) return fail('signed_out', 401);
  const rows = await attemptsOf(store, who.l);
  const openRow = rows.find((a) => a.status === 'open');

  if (data.action === 'resume') {
    if (openRow && openRow.session !== who.s) return fail('taken', 409);
    return json({ token: data.token, first: who.f, used: rows.length, open: openRow ? stateOf(openRow) : null });
  }

  if (data.action === 'begin') {
    if (openRow) {
      if (openRow.session !== who.s) return fail('taken', 409);
      return json({ used: rows.length, open: stateOf(openRow) });
    }
    if (rows.length >= MAX_ATTEMPTS) return fail('used_up', 403);
    const n = rows.length + 1;
    const now = new Date().toISOString();
    const attempt = { learner: who.l, n, status: 'open', source: null, session: who.s, revision: 1, cp: 1, answers: {}, startedAt: now, submittedAt: null, resetUsed: false };
    if (!(await create(store, key(who.l, n), attempt))) return fail('try_again', 409);
    return json({ used: n, open: stateOf(attempt) });
  }
  return fail('bad_request');
};

export const config = { path: '/api/start', method: 'POST' };
