import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';

import { PostgreSqlContainer } from '@testcontainers/postgresql';

import { createTestPrisma } from './database.js';
import { DATABASE_IMAGE } from './database-image.js';

export interface TestDatabase {
  readonly databaseUrl: string;
  readonly prisma: ReturnType<typeof createTestPrisma>;
  stop(): Promise<void>;
}

export async function startDatabaseContainer(namePrefix: string): Promise<TestDatabase> {
  // Random suffix: a container left behind by a failed run must not block the next one.
  const containerName = `${namePrefix}-${randomUUID().slice(0, 8)}`;
  const container = await new PostgreSqlContainer(DATABASE_IMAGE).withName(containerName).start();
  const databaseUrl = container.getConnectionUri();

  try {
    // Quiet by default: Prisma's migration log is only worth reading when it fails.
    execFileSync(
      'pnpm',
      ['exec', 'prisma', 'migrate', 'deploy', '--config', 'infrastructure/postgres/prisma.config.ts'],
      {
        env: { ...process.env, DATABASE_URL: databaseUrl, PRISMA_HIDE_UPDATE_MESSAGE: '1' },
        stdio: 'pipe',
        encoding: 'utf8',
      },
    );
  } catch (error) {
    await container.stop();
    throw error;
  }

  const prisma = createTestPrisma(databaseUrl);

  return {
    databaseUrl,
    prisma,
    async stop(): Promise<void> {
      try {
        await prisma.$disconnect();
      } finally {
        await container.stop();
      }
    },
  };
}
