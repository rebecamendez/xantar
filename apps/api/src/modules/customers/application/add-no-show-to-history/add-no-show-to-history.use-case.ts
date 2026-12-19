import { Injectable } from '@nestjs/common';

import { CustomerRepository } from '#modules/customers/domain/ports/customer-repository.port.js';

import type { AddNoShowToHistoryCommand, AddNoShowToHistoryResult } from './add-no-show-to-history.command.js';

@Injectable()
export class AddNoShowToHistoryUseCase {
  constructor(private readonly customers: CustomerRepository) {}

  public async execute(command: AddNoShowToHistoryCommand): Promise<AddNoShowToHistoryResult | null> {
    const noShowCount = await this.customers.incrementNoShowCount(command.customerId);
    return noShowCount === null ? null : { noShowCount };
  }
}
