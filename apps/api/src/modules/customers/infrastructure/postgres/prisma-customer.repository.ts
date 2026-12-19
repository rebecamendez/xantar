import { Injectable } from '@nestjs/common';

import type { Customer } from '#modules/customers/domain/customer.js';
import { CustomerRepository } from '#modules/customers/domain/ports/customer-repository.port.js';
import type { Customer as CustomerRow } from '#shared/infrastructure/postgres/generated/client.js';
import { PrismaService } from '#shared/infrastructure/postgres/prisma.service.js';

@Injectable()
export class PrismaCustomerRepository extends CustomerRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  public async findById(customerId: string): Promise<Customer | null> {
    const row = await this.prisma.customer.findUnique({ where: { id: customerId } });
    return row ? this.toDomain(row) : null;
  }

  private toDomain(row: CustomerRow): Customer {
    return {
      id: row.id,
      userId: row.userId,
      name: row.name,
      email: row.email,
      phone: row.phone,
      noShowCount: row.noShowCount,
    };
  }
}
