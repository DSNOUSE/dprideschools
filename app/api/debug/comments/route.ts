import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/** Disabled. This route used to return student records and report comments with no authentication. */
export function GET() {
  return NextResponse.json({ error: 'Not found' }, { status: 404 });
}
