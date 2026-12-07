import { NextRequest } from 'next/server';
import NextAuth from 'next-auth';
import { authOptions } from '@/lib/auth';
import { applyCanonicalAuthUrl } from '@/lib/canonical-url';

const handler = NextAuth(authOptions);

async function authHandler(
  req: NextRequest,
  context: { params: Promise<{ nextauth: string[] }> }
) {
  if (process.env.NODE_ENV === 'production') {
    applyCanonicalAuthUrl(req.headers.get('x-forwarded-host') || req.headers.get('host'));
  }
  return handler(req, context);
}

export { authHandler as GET, authHandler as POST };
