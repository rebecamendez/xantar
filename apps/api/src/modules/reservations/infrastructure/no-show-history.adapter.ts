import { Injectable } from '@nestjs/common';

import { AddNoShowToHistoryUseCase } from '#modules/customers/application/add-no-show-to-history/add-no-show-to-history.use-case.js';
import { GetCustomerUseCase } from '#modules/customers/application/get-customer/get-customer.use-case.js';

import { NoShowHistoryPort } from '../domain/ports/no-show-history.port.js';
import { CustomerNotFoundError } from '../domain/reservation.errors.js';

@Injectable()
export class NoShowHistoryAdapter extends NoShowHistoryPort {
  constructor(
    private readonly getCustomer: GetCustomerUseCase,
    private readonly addNoShowToHistory: AddNoShowToHistoryUseCase,
  ) {
    super();
  }

  public async findNoShowCount(customerId: string): Promise<number | null> {
    const customer = await this.getCustomer.execute({ customerId });
    return customer ? customer.noShowCount : null;
  }

  public async addNoShow(customerId: string): Promise<void> {
    const result = await this.addNoShowToHistory.execute({ customerId });
    if (!result) throw new CustomerNotFoundError(customerId);
  }
}
