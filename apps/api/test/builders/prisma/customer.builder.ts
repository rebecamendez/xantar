import { ANA } from '#test/fixtures/casa-xantar.js';

import type { Customer as CustomerRow, Prisma } from '../../../src/shared/infrastructure/postgres/generated/client.js';
import type { PrismaService } from '../../../src/shared/infrastructure/postgres/prisma.service.js';
import type { PrismaBuilder } from './builder.js';

export class PrismaCustomerBuilder implements PrismaBuilder<Prisma.CustomerUncheckedCreateInput, CustomerRow> {
  constructor(private readonly prisma: PrismaService) {}

  public build(overrides: Partial<Prisma.CustomerUncheckedCreateInput> = {}): Prisma.CustomerUncheckedCreateInput {
    return {
      id: ANA.id,
      name: ANA.name,
      userId: ANA.userId,
      email: ANA.email,
      phone: ANA.phone,
      noShowCount: 0,
      ...overrides,
    };
  }

  public save(overrides: Partial<Prisma.CustomerUncheckedCreateInput> = {}): Promise<CustomerRow> {
    return this.prisma.customer.create({ data: this.build(overrides) });
  }
}
