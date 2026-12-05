import 'server-only';
import { getEnv } from './env';

/** Site content documents edited from the admin panel, stored as JSON in KV. */
export const CONTENT_KEYS = ['projects', 'blog'] as const;
export type ContentKey = (typeof CONTENT_KEYS)[number];

export const MAX_CONTENT_BYTES = 2 * 1024 * 1024;
const HISTORY_TTL_SECONDS = 60 * 60 * 24 * 90; // keep previous versions for 90 days

export function isContentKey(k: string): k is ContentKey {
  return (CONTENT_KEYS as readonly string[]).includes(k);
}

const storeKey = (k: ContentKey) => `content/${k}.json`;

export async function readContent(key: ContentKey): Promise<unknown | null> {
  const env = await getEnv();
  try {
    return await env.MEDIA.get(storeKey(key), 'json');
  } catch {
    return null;
  }
}

export async function writeContent(key: ContentKey, value: unknown): Promise<void> {
  const env = await getEnv();
  const k = storeKey(key);
  // Keep the previous version so an accidental save can be rolled back.
  const prev = await env.MEDIA.get(k, 'text');
  if (prev) {
    await env.MEDIA.put(`content-history/${key}/${new Date().toISOString()}.json`, prev, {
      expirationTtl: HISTORY_TTL_SECONDS,
    });
  }
  await env.MEDIA.put(k, JSON.stringify(value));
}

// ── Validation ────────────────────────────────────────────────────────────────

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

/** Images must be site paths or https URLs: no base64 blobs, no javascript: or other schemes. */
export function isSafeImageRef(v: unknown): boolean {
  if (typeof v !== 'string') return false;
  if (v === '') return true;
  if (v.startsWith('/') && !v.startsWith('//')) return true;
  try {
    return new URL(v).protocol === 'https:';
  } catch {
    return false;
  }
}

/** Walks any JSON value and checks every `image` / `images` field. */
function imagesAreSafe(v: unknown): boolean {
  if (Array.isArray(v)) return v.every(imagesAreSafe);
  if (!isObj(v)) return true;
  for (const [k, val] of Object.entries(v)) {
    if (k === 'image' && !isSafeImageRef(val)) return false;
    if (k === 'images' && !(Array.isArray(val) && val.every(isSafeImageRef))) return false;
    if (!imagesAreSafe(val)) return false;
  }
  return true;
}

export function validateContent(key: ContentKey, value: unknown): string | null {
  if (key === 'projects') {
    if (!Array.isArray(value)) return 'projects must be an array';
    for (const p of value) {
      if (!isObj(p) || typeof p.id !== 'string' || typeof p.title !== 'string' || !Array.isArray(p.images)) {
        return 'invalid project entry';
      }
    }
  } else if (key === 'blog') {
    if (!isObj(value)) return 'blog must be an object';
    if ('articles' in value && !Array.isArray(value.articles)) return 'articles must be an array';
  }
  if (!imagesAreSafe(value)) return 'images must be site paths or https URLs';
  return null;
}
