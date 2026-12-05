import { AppConfig } from '../../src/shared/config/app-config.js';
import { PrismaService } from '../../src/shared/infrastructure/postgres/prisma.service.js';
import { TEST_JWT } from './credentials.js';

export function createTestPrisma(databaseUrl: string): PrismaService {
  // AppConfig validates the whole env, so it needs a JWT secret even though Prisma never uses it.
  return new PrismaService(new AppConfig({ DATABASE_URL: databaseUrl, JWT_SECRET: TEST_JWT.secret }));
}
