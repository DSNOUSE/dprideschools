import { getServerSession, type Session } from 'next-auth';
import { NextResponse } from 'next/server';
import { authOptions } from '@/lib/auth';

type StaffSession = Session;

function rolesOf(session: StaffSession): string[] {
  const roles = (session.user as { roles?: string[] } | undefined)?.roles;
  return roles ?? [];
}

/** Administrator or Teacher. Returns a response when the caller cannot continue. */
export async function requireStaff(): Promise<
  { session: StaffSession; error: null } | { session: null; error: NextResponse }
> {
  const session = await getServerSession(authOptions);
  if (!session) {
    return { session: null, error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) };
  }
  const roles = rolesOf(session);
  if (!roles.includes('Administrator') && !roles.includes('Teacher')) {
    return {
      session: null,
      error: NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 }),
    };
  }
  return { session, error: null };
}

/** Administrator only. */
export async function requireAdministrator(): Promise<
  { session: StaffSession; error: null } | { session: null; error: NextResponse }
> {
  const session = await getServerSession(authOptions);
  if (!session) {
    return { session: null, error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) };
  }
  if (!rolesOf(session).includes('Administrator')) {
    return {
      session: null,
      error: NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 }),
    };
  }
  return { session, error: null };
}
