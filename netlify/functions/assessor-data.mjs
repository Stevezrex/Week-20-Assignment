import { open, read, ASSESSMENT_ID } from '../lib/store.mjs';
import { json, fail, body } from '../lib/http.mjs';
import { signedIn, signIn, signOut } from '../lib/assessor.mjs';
import { MAX_SCORE, WRITTEN, writtenFrom } from '../lib/marking.mjs';

const TITLE = 'Week 20: multi client support shift';

function view(key, d) {
  if (key.startsWith('learner/')) return { id: d.id, name: d.name, email: d.email, emails: d.emails };
  return {
    learner: d.learner, n: d.n, status: d.status, source: d.source, resetUsed: d.resetUsed, cp: d.cp,
    startedAt: d.startedAt, submittedAt: d.submittedAt,
    score: d.status === 'submitted' ? d.score : null, written: writtenFrom(d.answers),
  };
}

export default async (req, context) => {
  const data = await body(req, 200000);
  if (!data) return fail('bad_request');
  const store = open(context);
  if (data.action === 'login') return signIn(store, data.passcode, context.ip);
  if (data.action === 'logout') return signOut();
  if (data.action !== 'list') return fail('bad_request');
  if (!signedIn(req)) return fail('signed_out', 401);

  const known = data.known && typeof data.known === 'object' ? data.known : {};
  const lists = await Promise.all(['learner/', 'attempt/'].map((prefix) => store.list({ prefix })));
  const blobs = lists.flatMap((l) => l.blobs);
  const todo = blobs.filter((b) => known[b.key] !== b.etag);
  const changed = {};
  for (let i = 0; i < todo.length; i += 12) {
    await Promise.all(todo.slice(i, i + 12).map(async (b) => {
      const rec = await read(store, b.key);
      if (rec) changed[b.key] = { etag: b.etag, data: view(b.key, rec.data) };
    }));
  }
  return json({ assessment: ASSESSMENT_ID, title: TITLE, max: MAX_SCORE, fields: WRITTEN, keys: blobs.map((b) => b.key), changed });
};

export const config = { path: '/api/assessor-data', method: 'POST' };
