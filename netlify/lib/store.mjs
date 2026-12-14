import { getStore } from '@netlify/blobs';

export const ASSESSMENT_ID = 'csva_w20_shift';

export const open = (context) => getStore({ name: `${ASSESSMENT_ID}-${context?.deploy?.context || 'dev'}`, consistency: 'strong' });

export const create = async (store, key, value) => (await store.setJSON(key, value, { onlyIfNew: true })).modified;

export const read = (store, key) => store.getWithMetadata(key, { type: 'json' });

export async function update(store, key, fn, tries = 5) {
  for (let i = 0; i < tries; i++) {
    const cur = await read(store, key);
    if (!cur) return { missing: true };
    const next = await fn(structuredClone(cur.data));
    if (next && 'stop' in next) return { stopped: next.stop, data: cur.data };
    const res = await store.setJSON(key, next, { onlyIfMatch: cur.etag });
    if (res.modified) return { data: next };
  }
  throw new Error(`write conflict on ${key}`);
}
