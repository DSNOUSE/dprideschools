import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import { databaseUrl } from './database-url';

const globalForPrisma = global as unknown as { prisma?: PrismaClient };

/** Drop channel binding (node-postgres cannot negotiate it) and require TLS. */
export function normalizeDatabaseUrl(connectionString: string): string {
  const url = new URL(connectionString);
  url.searchParams.delete('channel_binding');
  const local = url.hostname === 'localhost' || url.hostname === '127.0.0.1';
  if (!local) {
    if (!url.searchParams.get('sslmode')) {
      url.searchParams.set('sslmode', 'require');
    }
    // pg 8 treats sslmode=require as verify-full unless libpq compatibility is on.
    url.searchParams.set('uselibpqcompat', 'true');
  }
  return url.toString();
}

function createPrisma() {
  const connectionString = databaseUrl();
  if (!connectionString) {
    throw new Error('DPRIDE_DATABASE_URL or DATABASE_URL is not set at runtime');
  }

  const serverless = process.env.VERCEL === '1' || Boolean(process.env.AWS_LAMBDA_FUNCTION_NAME);
  const pool = new Pool({
    connectionString: normalizeDatabaseUrl(connectionString),
    max: serverless ? 1 : 10,
    idleTimeoutMillis: serverless ? 10_000 : 30_000,
    connectionTimeoutMillis: 10_000,
    allowExitOnIdle: serverless,
  });
  const adapter = new PrismaPg(pool);
  return new PrismaClient({ adapter });
}

export const prisma = globalForPrisma.prisma ?? createPrisma();
globalForPrisma.prisma = prisma;
