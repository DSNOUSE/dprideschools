/**
 * The one school database.
 * DPRIDE_DATABASE_URL is the name this project controls. DATABASE_URL is
 * accepted because the Neon integration may set it, then both names are
 * the same string for the rest of the process.
 */
export function databaseUrl(): string | undefined {
  const env = process.env;
  const url = env.DPRIDE_DATABASE_URL || env.DATABASE_URL;
  if (url) env.DATABASE_URL = url;
  return url;
}
