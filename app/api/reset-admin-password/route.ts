import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/** Disabled. This route used to set the admin password with no authentication. */
function gone() {
  return NextResponse.json({ error: 'Not found' }, { status: 404 });
}

export function GET() {
  return gone();
}

export function POST() {
  return gone();
}
