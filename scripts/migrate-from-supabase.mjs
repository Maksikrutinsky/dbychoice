// One-time migration: Supabase (old backend) → Cloudflare Workers KV.
// 1. Downloads the portfolio + blog JSON and every image stored in Supabase Storage.
// 2. Rewrites image URLs to /media/uploads/... and uploads everything to KV (binding MEDIA).
//
// Usage:
//   SUPABASE_URL=https://xxxx.supabase.co SUPABASE_ANON_KEY=... node scripts/migrate-from-supabase.mjs [--local] [--dry-run]
//
// Files are also kept in ./migration as a backup.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { execFileSync } from 'node:child_process';

const { SUPABASE_URL, SUPABASE_ANON_KEY } = process.env;
if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.error('Set SUPABASE_URL and SUPABASE_ANON_KEY');
  process.exit(1);
}
const OUT = 'migration';
const where = process.argv.includes('--local') ? '--local' : '--remote';
const dryRun = process.argv.includes('--dry-run');

const STORAGE_PREFIX = `${SUPABASE_URL.replace(/\/$/, '')}/storage/v1/object/public/portfolio/`;
const KEYS = { projects: 'projects', blog_data: 'blog' };

function kvPut(key, file, contentType) {
  if (dryRun) return console.log(`  (dry-run) would upload ${key}`);
  const args = ['wrangler', 'kv', 'key', 'put', key, '--binding', 'MEDIA', '--path', file, where];
  if (contentType !== 'application/json') args.push('--metadata', JSON.stringify({ contentType }));
  execFileSync('npx', args, { stdio: ['ignore', 'ignore', 'inherit'] });
}

const res = await fetch(`${SUPABASE_URL}/rest/v1/portfolio_data?select=key,value`, {
  headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
});
if (!res.ok) throw new Error(`Supabase read failed: ${res.status} ${await res.text()}`);
const rows = await res.json();
console.log(`Found ${rows.length} content rows: ${rows.map((r) => r.key).join(', ')}`);

const urlMap = new Map(); // supabase url → /media/uploads/...
let base64Count = 0;

function collect(v) {
  if (typeof v === 'string') {
    if (v.startsWith(STORAGE_PREFIX)) {
      const path = decodeURIComponent(v.slice(STORAGE_PREFIX.length).split('?')[0]);
      urlMap.set(v, `uploads/${path}`);
    } else if (v.startsWith('data:image/')) base64Count++;
  } else if (Array.isArray(v)) v.forEach(collect);
  else if (v && typeof v === 'object') Object.values(v).forEach(collect);
}
rows.forEach((r) => collect(r.value));
console.log(`Found ${urlMap.size} images in Supabase Storage${base64Count ? `, ${base64Count} inline base64 images (will be extracted)` : ''}`);

// Inline base64 images (old fallback) are pulled out into files too.
let b64i = 0;
async function rewrite(v) {
  if (typeof v === 'string') {
    if (urlMap.has(v)) return `/media/${urlMap.get(v)}`;
    const m = v.match(/^data:(image\/(jpeg|png|webp|gif|avif));base64,(.+)$/);
    if (m) {
      const ext = m[2] === 'jpeg' ? 'jpg' : m[2];
      const key = `uploads/migrated/${Date.now()}-${b64i++}.${ext}`;
      const file = join(OUT, key);
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, Buffer.from(m[3], 'base64'));
      kvPut(key, file, m[1]);
      return `/media/${key}`;
    }
    return v;
  }
  if (Array.isArray(v)) return Promise.all(v.map(rewrite));
  if (v && typeof v === 'object') {
    const out = {};
    for (const [k, val] of Object.entries(v)) out[k] = await rewrite(val);
    return out;
  }
  return v;
}

let n = 0;
for (const [url, key] of urlMap) {
  n++;
  const file = join(OUT, key);
  mkdirSync(dirname(file), { recursive: true });
  const img = await fetch(url);
  if (!img.ok) {
    console.warn(`  ! ${img.status} ${url} (kept original URL)`);
    urlMap.delete(url);
    continue;
  }
  const type = img.headers.get('content-type') ?? 'image/jpeg';
  writeFileSync(file, Buffer.from(await img.arrayBuffer()));
  kvPut(key, file, type);
  console.log(`  [${n}/${urlMap.size}] ${key}`);
}

for (const row of rows) {
  const name = KEYS[row.key];
  if (!name) continue;
  const value = await rewrite(row.value);
  const file = join(OUT, 'content', `${name}.json`);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(value));
  kvPut(`content/${name}.json`, file, 'application/json');
  console.log(`✓ content/${name}.json`);
}
console.log(`\nDone. Backup copy in ./${OUT}`);
