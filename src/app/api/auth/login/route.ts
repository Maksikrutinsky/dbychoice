import { NextRequest, NextResponse } from 'next/server';
import { createSessionToken, isSameOrigin, setSessionCookie, verifyPassword } from '@/lib/server/auth';
import { getEnv } from '@/lib/server/env';

export async function POST(req: NextRequest) {
  if (!isSameOrigin(req)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const env = await getEnv();
  const ip = req.headers.get('cf-connecting-ip') ?? 'unknown';
  if (env.LOGIN_LIMITER) {
    const { success } = await env.LOGIN_LIMITER.limit({ key: `login:${ip}` });
    if (!success) {
      return NextResponse.json({ error: 'Too many attempts. Wait a minute and try again.' }, { status: 429 });
    }
  }

  let password = '';
  try {
    const body = (await req.json()) as { password?: unknown };
    if (typeof body.password === 'string') password = body.password.slice(0, 256);
  } catch {
    // fall through with empty password
  }

  if (!password || !(await verifyPassword(password))) {
    return NextResponse.json({ error: 'Incorrect password. Please try again.' }, { status: 401 });
  }

  const res = NextResponse.json({ ok: true });
  setSessionCookie(res, await createSessionToken());
  return res;
}
