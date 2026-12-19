import { Injectable } from '@nestjs/common';

import { GetCustomerUseCase } from '#modules/customers/application/get-customer/get-customer.use-case.js';
import { RecordNoShowUseCase } from '#modules/customers/application/record-no-show/record-no-show.use-case.js';

import { NoShowHistoryPort } from '../domain/ports/no-show-history.port.js';
import { CustomerNotFoundError } from '../domain/reservation.errors.js';

@Injectable()
export class NoShowHistoryAdapter extends NoShowHistoryPort {
  constructor(
    private readonly getCustomer: GetCustomerUseCase,
    private readonly recordCustomerNoShow: RecordNoShowUseCase,
  ) {
    super();
  }

  public async findNoShowCount(customerId: string): Promise<number | null> {
    const customer = await this.getCustomer.execute({ customerId });
    return customer ? customer.noShowCount : null;
  }

  public async recordNoShow(customerId: string): Promise<void> {
    const result = await this.recordCustomerNoShow.execute({ customerId });
    if (!result) throw new CustomerNotFoundError(customerId);
  }
}
