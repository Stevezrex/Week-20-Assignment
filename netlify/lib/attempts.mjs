import { update } from './store.mjs';
import { verify, fail } from './http.mjs';
import { contentFor, fieldsFor, LAST } from './content.mjs';
import { mark } from './marking.mjs';

export const MAX_ATTEMPTS = 3;
export const key = (learner, n) => `attempt/${learner}/${n}`;

export async function attemptsOf(store, learner) {
  const { blobs } = await store.list({ prefix: `attempt/${learner}/` });
  const rows = await Promise.all(blobs.map((b) => store.get(b.key, { type: 'json' })));
  return rows.filter(Boolean).sort((a, b) => a.n - b.n);
}

export const session = (token) => verify('learner', token);

export function clean(cp, entries) {
  const out = {};
  if (!entries || typeof entries !== 'object') return out;
  for (const [k, f] of fieldsFor(cp)) {
    const v = entries[k];
    if (v === undefined) continue;
    if (f.type === 'one' && f.values.includes(v)) out[k] = v;
    else if (f.type === 'many' && Array.isArray(v)) out[k] = [...new Set(v.filter((x) => f.values.includes(x)))];
    else if (f.type === 'short' && typeof v === 'string') out[k] = v.slice(0, 16);
    else if (f.type === 'long' && typeof v === 'string') out[k] = v.slice(0, 1500);
  }
  return out;
}

export const stateOf = (a) => ({
  n: a.n, cp: a.cp, revision: a.revision, resetUsed: a.resetUsed,
  entries: a.answers[a.cp] ?? {}, content: contentFor(a.cp),
});

export function finalise(a, source) {
  const { score, itemMarks } = mark(a.answers);
  return { ...a, status: 'submitted', source, score, itemMarks, revision: a.revision + 1, submittedAt: new Date().toISOString() };
}

export async function change(store, who, req, fn) {
  const n = Number(req.n);
  if (!Number.isInteger(n) || n < 1 || n > MAX_ATTEMPTS) return { response: fail('bad_request') };
  const op = typeof req.op === 'string' ? req.op.slice(0, 40) : null;
  const res = await update(store, key(who.l, n), (a) => {
    if (op && a.lastOp === op) return { stop: 'repeat' };
    if (a.status !== 'open') return { stop: 'closed' };
    if (a.session !== who.s) return { stop: 'taken' };
    if (a.revision !== req.revision) return { stop: 'stale' };
    const next = fn(a);
    if ('stop' in next) return next;
    return { ...next, lastOp: op };
  });
  if (res.missing) return { response: fail('not_found', 404) };
  if (res.stopped === 'repeat') return { attempt: res.data, repeated: true };
  if (res.stopped === 'stale') return { response: fail('stale', 409, { state: stateOf(res.data) }) };
  if (res.stopped) return { response: fail(res.stopped, 409) };
  return { attempt: res.data };
}

export { LAST };
