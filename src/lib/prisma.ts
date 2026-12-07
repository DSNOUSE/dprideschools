import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';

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

function databaseUrl(): string | undefined {
  // Read through a local binding so Next does not freeze the URL at build time.
  // The Vercel Neon integration owns DATABASE_URL and can keep the stale project.
  // DPRIDE_DATABASE_URL is the project-owned override for the repaired database.
  const env = process.env;
  return env.DPRIDE_DATABASE_URL || env.DATABASE_URL;
}

function createPrisma() {
  const connectionString = databaseUrl();
  if (!connectionString) {
    throw new Error('DATABASE_URL is not set at runtime');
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
