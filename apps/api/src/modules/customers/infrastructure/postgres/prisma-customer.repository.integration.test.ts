import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import type { PrismaService } from '#shared/infrastructure/postgres/prisma.service.js';
import { PrismaCustomerBuilder } from '#test/builders/prisma/customer.builder.js';
import { MISSING_ID } from '#test/builders/prisma/ids.js';
import { ANA } from '#test/fixtures/casa-xantar.js';
import { startDatabaseContainer, type TestDatabase } from '#test/support/testcontainers.setup.js';

import { PrismaCustomerRepository } from './prisma-customer.repository.js';

let database: TestDatabase | undefined;
let repository: PrismaCustomerRepository;

const CUSTOMER_ID = ANA.id;
const UNKNOWN_CUSTOMER_ID = MISSING_ID;

async function prepareScenario(prisma: PrismaService): Promise<void> {
  await new PrismaCustomerBuilder(prisma).save({ id: CUSTOMER_ID, noShowCount: 2 });
}

describe('PrismaCustomerRepository', () => {
  beforeAll(async () => {
    database = await startDatabaseContainer('customers-repository');
    repository = new PrismaCustomerRepository(database.prisma);
    await prepareScenario(database.prisma);
  });

  afterAll(async () => {
    await database?.stop();
  });

  describe('findById', () => {
    describe('given a stored customer with every field filled in', () => {
      it('should return the customer with every field', async () => {
        expect(await repository.findById(CUSTOMER_ID)).toStrictEqual({
          id: CUSTOMER_ID,
          userId: 'user-ana',
          name: 'Ana García',
          email: 'ana@example.com',
          phone: '+34600000101',
          noShowCount: 2,
        });
      });
    });

    describe('given no customer with the requested id', () => {
      it('should return null', async () => {
        expect(await repository.findById(UNKNOWN_CUSTOMER_ID)).toBeNull();
      });
    });
  });
  describe('incrementNoShowCount', () => {
    describe('given a stored customer', () => {
      it('should add one and return the new count', async () => {
        const first = await repository.incrementNoShowCount(CUSTOMER_ID);
        const second = await repository.incrementNoShowCount(CUSTOMER_ID);

        expect([first, second]).toStrictEqual([3, 4]);
        expect((await repository.findById(CUSTOMER_ID))?.noShowCount).toBe(4);
      });

      it('should count every one when several come at once', async () => {
        const counts = await Promise.all([1, 2, 3].map(() => repository.incrementNoShowCount(CUSTOMER_ID)));

        expect([...counts].sort()).toStrictEqual([5, 6, 7]);
      });
    });

    describe('given no customer with the requested id', () => {
      it('should return null', async () => {
        expect(await repository.incrementNoShowCount(UNKNOWN_CUSTOMER_ID)).toBeNull();
      });
    });
  });

  describe('findByIds', () => {
    describe('given stored customers', () => {
      it('should find the ones asked for and leave out the rest', async () => {
        const found = await repository.findByIds([CUSTOMER_ID, UNKNOWN_CUSTOMER_ID]);

        expect(found.map((customer) => customer.id)).toStrictEqual([CUSTOMER_ID]);
      });

      it('should find nothing when asked for none', async () => {
        expect(await repository.findByIds([])).toStrictEqual([]);
      });
    });
  });
});
