import { Injectable } from '@nestjs/common';

import { CustomerRepository } from '#modules/customers/domain/ports/customer-repository.port.js';

import type { GetCustomerQuery, GetCustomerResult } from './get-customer.query.js';

@Injectable()
export class GetCustomerUseCase {
  constructor(private readonly customers: CustomerRepository) {}

  public async execute(query: GetCustomerQuery): Promise<GetCustomerResult | null> {
    const customer = await this.customers.findById(query.customerId);
    if (!customer) return null;

    return { id: customer.id, name: customer.name, noShowCount: customer.noShowCount };
  }
}
