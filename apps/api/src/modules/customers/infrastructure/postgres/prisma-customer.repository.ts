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

  public async findByIds(customerIds: readonly string[]): Promise<Customer[]> {
    const rows = await this.prisma.customer.findMany({ where: { id: { in: [...customerIds] } } });
    return rows.map((row) => this.toDomain(row));
  }

  public async incrementNoShowCount(customerId: string): Promise<number | null> {
    const rows = await this.prisma.client.$queryRaw<{ no_show_count: number }[]>`
      UPDATE customers SET no_show_count = no_show_count + 1, updated_at = now()
      WHERE id = ${customerId}::uuid
      RETURNING no_show_count`;
    return rows[0]?.no_show_count ?? null;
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
