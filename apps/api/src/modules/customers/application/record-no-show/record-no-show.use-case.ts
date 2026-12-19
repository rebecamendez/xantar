import { Injectable } from '@nestjs/common';

import { CustomerRepository } from '#modules/customers/domain/ports/customer-repository.port.js';

import type { RecordNoShowCommand, RecordNoShowResult } from './record-no-show.command.js';

@Injectable()
export class RecordNoShowUseCase {
  constructor(private readonly customers: CustomerRepository) {}

  public async execute(command: RecordNoShowCommand): Promise<RecordNoShowResult | null> {
    const noShowCount = await this.customers.incrementNoShowCount(command.customerId);
    return noShowCount === null ? null : { noShowCount };
  }
}
