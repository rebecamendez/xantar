import { existsSync } from 'node:fs';

import { defineConfig } from 'prisma/config';

// Prisma CLI does not load .env by itself; locally we keep DATABASE_URL there.
if (existsSync('.env')) process.loadEnvFile('.env');

export default defineConfig({
  schema: 'schema',
  migrations: {
    path: 'migrations',
    seed: 'tsx infrastructure/postgres/seed.ts',
  },
  datasource: {
    url: process.env['DATABASE_URL'] ?? '',
  },
});
