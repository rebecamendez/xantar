/** Local development data: the same Casa Xantar the tests use. */
import { PrismaPg } from '@prisma/adapter-pg';

import { PrismaClient } from '../../src/shared/infrastructure/postgres/generated/client.js';
import {
  ANA,
  CASA_XANTAR,
  CASA_XANTAR_SHIFT_TIMES,
  CASA_XANTAR_TABLES,
  XOAN,
} from '../../test/fixtures/casa-xantar.js';

const databaseUrl = process.env['DATABASE_URL'];
if (!databaseUrl) throw new Error('DATABASE_URL is not set');

async function seedExampleData(prisma: PrismaClient): Promise<void> {
  // The restaurant goes first: every other row points at it.
  // createMany is one round trip per table; skipDuplicates leaves local edits alone.
  await prisma.restaurant.createMany({ data: [CASA_XANTAR], skipDuplicates: true });
  await prisma.shift.createMany({
    data: CASA_XANTAR_SHIFT_TIMES.map((shift) => ({ ...shift, restaurantId: CASA_XANTAR.id })),
    skipDuplicates: true,
  });
  await prisma.table.createMany({
    data: CASA_XANTAR_TABLES.map((table) => ({ ...table, restaurantId: CASA_XANTAR.id })),
    skipDuplicates: true,
  });
  await prisma.customer.createMany({ data: [ANA, XOAN], skipDuplicates: true });
}

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl }) });

try {
  await seedExampleData(prisma);
} finally {
  await prisma.$disconnect();
}
