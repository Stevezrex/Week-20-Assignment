import { createHmac, timingSafeEqual, randomBytes, createHash } from 'node:crypto';

const BASE = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' };

export const json = (body, status = 200, headers = {}) => new Response(JSON.stringify(body), { status, headers: { ...BASE, ...headers } });
export const fail = (code, status = 400, extra = {}) => json({ error: code, ...extra }, status);

export async function body(req, max = 24000) {
  if (req.method !== 'POST') return null;
  if (!(req.headers.get('content-type') || '').includes('application/json')) return null;
  const raw = await req.text();
  if (raw.length > max) return null;
  try {
    const v = JSON.parse(raw);
    return v && typeof v === 'object' && !Array.isArray(v) ? v : null;
  } catch { return null; }
}

export const id = (bytes = 12) => randomBytes(bytes).toString('base64url');
export const sha = (s) => createHash('sha256').update(s).digest('hex');

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error('SESSION_SECRET is missing or shorter than 32 characters');
  return s;
}
const mac = (kind, data) => createHmac('sha256', secret()).update(`${kind}.${data}`).digest('base64url');

export function sign(kind, payload, ttlSeconds) {
  const data = Buffer.from(JSON.stringify({ ...payload, x: Math.floor(Date.now() / 1000) + ttlSeconds })).toString('base64url');
  return `${data}.${mac(kind, data)}`;
}

export function verify(kind, token) {
  if (typeof token !== 'string' || token.length > 1000) return null;
  const [data, sig] = token.split('.');
  if (!data || !sig) return null;
  const want = Buffer.from(mac(kind, data));
  const got = Buffer.from(sig);
  if (want.length !== got.length || !timingSafeEqual(want, got)) return null;
  try {
    const p = JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
    return p.x > Date.now() / 1000 ? p : null;
  } catch { return null; }
}
