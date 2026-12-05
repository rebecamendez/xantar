import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { PrismaCustomerBuilder } from '#test/builders/prisma/customer.builder.js';
import { MISSING_ID } from '#test/builders/prisma/ids.js';
import { ANA } from '#test/fixtures/casa-xantar.js';
import { startDatabaseContainer, type TestDatabase } from '#test/support/testcontainers.setup.js';

import type { PrismaService } from '../../../../shared/infrastructure/postgres/prisma.service.js';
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
});
