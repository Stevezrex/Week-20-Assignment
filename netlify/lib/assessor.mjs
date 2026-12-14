import { timingSafeEqual } from 'node:crypto';
import { sign, verify, sha, fail, json } from './http.mjs';

const HOURS = 8;
const TRIES = 5;
const LOCK_MS = 15 * 60 * 1000;
const cookie = (value, maxAge) => `asopo_a=${value}; HttpOnly; Secure; SameSite=Strict; Path=/api; Max-Age=${maxAge}`;

export function signedIn(req) {
  const m = /(?:^|;\s*)asopo_a=([^;]+)/.exec(req.headers.get('cookie') || '');
  return !!(m && verify('assessor', m[1]));
}

export async function signIn(store, passcode, ip) {
  const want = process.env.ASSESSOR_PASSCODE || '';
  if (want.length < 16) return fail('not_configured', 500);
  const lockKey = `lock/${sha(ip || 'unknown')}`;
  const lock = (await store.get(lockKey, { type: 'json' })) || { n: 0, until: 0 };
  if (lock.until > Date.now()) return fail('locked', 429);
  const ok = timingSafeEqual(Buffer.from(sha(String(passcode ?? ''))), Buffer.from(sha(want)));
  if (!ok) {
    const n = lock.until ? 1 : lock.n + 1;
    await store.setJSON(lockKey, { n, until: n >= TRIES ? Date.now() + LOCK_MS : 0 });
    return fail(n >= TRIES ? 'locked' : 'wrong_passcode', n >= TRIES ? 429 : 401);
  }
  if (lock.n) await store.delete(lockKey);
  return json({ ok: true }, 200, { 'set-cookie': cookie(sign('assessor', { r: 'a' }, HOURS * 3600), HOURS * 3600) });
}

export const signOut = () => json({ ok: true }, 200, { 'set-cookie': cookie('', 0) });
