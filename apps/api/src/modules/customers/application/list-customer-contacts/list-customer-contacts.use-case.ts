import { Injectable } from '@nestjs/common';

import { CustomerRepository } from '#modules/customers/domain/ports/customer-repository.port.js';

import type { ListCustomerContactsQuery, ListCustomerContactsResult } from './list-customer-contacts.query.js';

@Injectable()
export class ListCustomerContactsUseCase {
  constructor(private readonly customers: CustomerRepository) {}

  public async execute(query: ListCustomerContactsQuery): Promise<ListCustomerContactsResult> {
    const found = await this.customers.findByIds(query.customerIds);
    return {
      customers: found.map(({ id, name, phone, noShowCount }) => ({ id, name, phone, noShowCount })),
    };
  }
}
