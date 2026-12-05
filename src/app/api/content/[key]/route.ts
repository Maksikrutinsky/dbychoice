import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/server/auth';
import { MAX_CONTENT_BYTES, isContentKey, readContent, validateContent, writeContent } from '@/lib/server/content';

type Ctx = { params: Promise<{ key: string }> };

export async function GET(_req: NextRequest, { params }: Ctx) {
  const { key } = await params;
  if (!isContentKey(key)) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const value = await readContent(key);
  return NextResponse.json(
    { value },
    { headers: { 'Cache-Control': 'public, max-age=0, s-maxage=30, stale-while-revalidate=300' } },
  );
}

export async function PUT(req: NextRequest, { params }: Ctx) {
  const denied = await requireAdmin(req);
  if (denied) return denied;

  const { key } = await params;
  if (!isContentKey(key)) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const raw = await req.text();
  if (raw.length > MAX_CONTENT_BYTES) {
    return NextResponse.json({ error: 'Content too large' }, { status: 413 });
  }

  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const invalid = validateContent(key, value);
  if (invalid) return NextResponse.json({ error: invalid }, { status: 400 });

  await writeContent(key, value);
  return NextResponse.json({ ok: true });
}
