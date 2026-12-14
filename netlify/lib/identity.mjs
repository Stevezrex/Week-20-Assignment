import { create, read, update } from './store.mjs';
import { id, sha } from './http.mjs';

const normaliseName = (s) => String(s).normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()
  .replace(/['’`]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim().split(' ').sort().join(' ');
const normaliseEmail = (s) => String(s).trim().toLowerCase();

export function checkIdentity(name, email) {
  const n = String(name ?? '').trim().replace(/\s+/g, ' ');
  const e = String(email ?? '').trim();
  if (n.length < 2 || n.length > 80 || !/\p{L}/u.test(n)) return null;
  if (e.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) return null;
  return { name: n, email: e };
}

export async function findLearner(store, { name, email }) {
  const nameKey = `name/${sha(normaliseName(name))}`;
  const emailKey = `email/${sha(normaliseEmail(email))}`;
  for (let i = 0; i < 4; i++) {
    const [byName, byEmail] = await Promise.all([store.get(nameKey), store.get(emailKey)]);
    if (byName && byEmail && byName !== byEmail) return { refused: true };
    const found = byEmail || byName;
    if (found) {
      let rec = await read(store, `learner/${found}`);
      if (!rec) {
        await create(store, `learner/${found}`, { id: found, name, email, emails: [normaliseEmail(email)], createdAt: new Date().toISOString() });
        rec = await read(store, `learner/${found}`);
      }
      if (!byEmail) {
        if (!(await store.set(emailKey, found, { onlyIfNew: true })).modified) continue;
        await update(store, `learner/${found}`, (l) => ({ ...l, emails: [...new Set([...l.emails, normaliseEmail(email)])] }));
      }
      return { learner: rec.data };
    }
    const fresh = id();
    if (!(await store.set(nameKey, fresh, { onlyIfNew: true })).modified) continue;
    if (!(await store.set(emailKey, fresh, { onlyIfNew: true })).modified) { await store.delete(nameKey); continue; }
    const learner = { id: fresh, name, email, emails: [normaliseEmail(email)], createdAt: new Date().toISOString() };
    await create(store, `learner/${fresh}`, learner);
    return { learner };
  }
  throw new Error('identity lookup did not settle');
}
