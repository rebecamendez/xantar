import { Injectable } from '@nestjs/common';

import { GetTableUsageUseCase } from '#modules/reservations/application/get-table-usage/get-table-usage.use-case.js';

import { TableUsagePort } from '../domain/ports/table-usage.port.js';
import type { TableUsage } from '../domain/table-usage.js';

@Injectable()
export class TableUsageAdapter extends TableUsagePort {
  constructor(private readonly getTableUsage: GetTableUsageUseCase) {
    super();
  }

  public findUpcomingUsage(restaurantId: string, tableId: string): Promise<TableUsage> {
    return this.getTableUsage.execute({ restaurantId, tableId });
  }
}
