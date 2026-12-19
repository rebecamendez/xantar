import { Injectable } from '@nestjs/common';

import { ListCustomerContactsUseCase } from '#modules/customers/application/list-customer-contacts/list-customer-contacts.use-case.js';

import { type CustomerContact, CustomerContactsPort } from '../domain/ports/customer-contacts.port.js';

@Injectable()
export class CustomerContactsAdapter extends CustomerContactsPort {
  constructor(private readonly listCustomerContacts: ListCustomerContactsUseCase) {
    super();
  }

  public async findContacts(customerIds: readonly string[]): Promise<CustomerContact[]> {
    const { customers } = await this.listCustomerContacts.execute({ customerIds });
    return [...customers];
  }
}
