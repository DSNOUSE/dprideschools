import { afterEach, describe, expect, it } from 'vitest';
import { databaseUrl } from '@/lib/database-url';

const ORIGINAL = {
  DATABASE_URL: process.env.DATABASE_URL,
  DPRIDE_DATABASE_URL: process.env.DPRIDE_DATABASE_URL,
};

afterEach(() => {
  process.env.DATABASE_URL = ORIGINAL.DATABASE_URL;
  process.env.DPRIDE_DATABASE_URL = ORIGINAL.DPRIDE_DATABASE_URL;
});

describe('databaseUrl', () => {
  it('uses DPRIDE_DATABASE_URL and copies it onto DATABASE_URL', () => {
    process.env.DPRIDE_DATABASE_URL = 'postgresql://school.example/live';
    process.env.DATABASE_URL = 'postgresql://school.example/other';

    expect(databaseUrl()).toBe('postgresql://school.example/live');
    expect(process.env.DATABASE_URL).toBe('postgresql://school.example/live');
  });

  it('falls back to DATABASE_URL when the project name is unset', () => {
    delete process.env.DPRIDE_DATABASE_URL;
    process.env.DATABASE_URL = 'postgresql://school.example/fallback';

    expect(databaseUrl()).toBe('postgresql://school.example/fallback');
  });

  it('returns undefined when neither name is set', () => {
    delete process.env.DPRIDE_DATABASE_URL;
    delete process.env.DATABASE_URL;

    expect(databaseUrl()).toBeUndefined();
  });
});
