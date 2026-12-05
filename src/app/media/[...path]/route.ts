import { NextRequest } from 'next/server';
import { getEnv } from '@/lib/server/env';

// Only uploads/ is public. content/ and content-history/ are never served raw.
const PUBLIC_PREFIXES = ['uploads/'];

type Ctx = { params: Promise<{ path: string[] }> };

export async function GET(req: NextRequest, { params }: Ctx) {
  const { path } = await params;
  const key = path.map(decodeURIComponent).join('/');

  if (key.includes('..') || !PUBLIC_PREFIXES.some((p) => key.startsWith(p))) {
    return new Response('Not found', { status: 404 });
  }

  // Upload keys are unique and never overwritten, so the key itself is a stable ETag.
  const etag = `"${key.split('/').pop()}"`;
  const headers = new Headers({
    ETag: etag,
    'Cache-Control': 'public, max-age=31536000, immutable',
    'X-Content-Type-Options': 'nosniff',
  });
  if (req.headers.get('if-none-match') === etag) return new Response(null, { status: 304, headers });

  const env = await getEnv();
  const { value, metadata } = await env.MEDIA.getWithMetadata<{ contentType?: string }>(key, {
    type: 'arrayBuffer',
    cacheTtl: 86400,
  });
  if (!value) return new Response('Not found', { status: 404 });

  headers.set('Content-Type', metadata?.contentType ?? 'application/octet-stream');
  headers.set('Content-Length', String(value.byteLength));
  return new Response(value, { headers });
}
