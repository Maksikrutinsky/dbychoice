import { NextRequest, NextResponse } from 'next/server';
import { isAdmin } from '@/lib/server/auth';

export async function GET(req: NextRequest) {
  return NextResponse.json(
    { authenticated: await isAdmin(req) },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
