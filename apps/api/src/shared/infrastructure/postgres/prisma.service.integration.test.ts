import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { PrismaCustomerBuilder } from '#test/builders/prisma/customer.builder.js';
import { ANA } from '#test/fixtures/casa-xantar.js';
import { startDatabaseContainer, type TestDatabase } from '#test/support/testcontainers.setup.js';

import { Prisma } from './generated/client.js';
import type { PrismaService } from './prisma.service.js';

let database: TestDatabase | undefined;
let prisma: PrismaService;

const CUSTOMER_ID = ANA.id;
// What leaks in at runtime when an optional input is missing: the types say string, the value is undefined.
const MISSING_ID = undefined as unknown as string;

async function prepareScenario(client: PrismaService): Promise<void> {
  await new PrismaCustomerBuilder(client).save({ id: CUSTOMER_ID });
}

describe('PrismaService', () => {
  beforeAll(async () => {
    database = await startDatabaseContainer('prisma-service');
    prisma = database.prisma;
    await prepareScenario(prisma);
  });

  afterAll(async () => {
    await database?.stop();
  });

  // Guards the strictUndefinedChecks preview feature: without it, Prisma drops the
  // undefined filter and the delete matches every row.
  describe('given a stored customer', () => {
    describe('when a delete filters by an undefined id', () => {
      it('should reject the query and keep every row', async () => {
        await expect(prisma.customer.deleteMany({ where: { id: MISSING_ID } })).rejects.toThrow(
          Prisma.PrismaClientValidationError,
        );
        expect(await prisma.customer.count()).toBe(1);
      });
    });

    describe('when a field is omitted on purpose with Prisma.skip', () => {
      it('should run the query without that filter', async () => {
        expect(await prisma.customer.count({ where: { id: Prisma.skip } })).toBe(1);
      });
    });
  });
  describe('runInTransaction', () => {
    describe('given two writes made through client', () => {
      describe('when the work fails after the first', () => {
        it('should undo both', async () => {
          await expect(
            prisma.runInTransaction(async () => {
              await prisma.client.customer.update({ where: { id: CUSTOMER_ID }, data: { noShowCount: 5 } });
              throw new Error('boom');
            }),
          ).rejects.toThrow('boom');

          expect((await prisma.customer.findUniqueOrThrow({ where: { id: CUSTOMER_ID } })).noShowCount).toBe(0);
        });
      });

      describe('when the work succeeds', () => {
        it('should keep them, also when a nested call joins the transaction', async () => {
          await prisma.runInTransaction(() =>
            prisma.runInTransaction(async () => {
              await prisma.client.customer.update({ where: { id: CUSTOMER_ID }, data: { noShowCount: 1 } });
            }),
          );

          expect((await prisma.customer.findUniqueOrThrow({ where: { id: CUSTOMER_ID } })).noShowCount).toBe(1);
        });
      });
    });
  });
});
