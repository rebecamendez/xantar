import { Injectable } from '@nestjs/common';

import { GetCustomerUseCase } from '#modules/customers/application/get-customer/get-customer.use-case.js';

import { NoShowHistoryPort } from '../domain/ports/no-show-history.port.js';

@Injectable()
export class NoShowHistoryAdapter extends NoShowHistoryPort {
  constructor(private readonly getCustomer: GetCustomerUseCase) {
    super();
  }

  public async findNoShowCount(customerId: string): Promise<number | null> {
    const customer = await this.getCustomer.execute({ customerId });
    return customer ? customer.noShowCount : null;
  }
}
