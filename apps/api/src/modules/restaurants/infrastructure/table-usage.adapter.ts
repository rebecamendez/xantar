import { Injectable } from '@nestjs/common';
import { ModuleRef } from '@nestjs/core';

import { GetTableUsageUseCase } from '#modules/reservations/application/get-table-usage/get-table-usage.use-case.js';

import { TableUsagePort } from '../domain/ports/table-usage.port.js';
import type { TableUsage } from '../domain/table-usage.js';

/** Looks the use case up when called: importing its module would close a circle. */
@Injectable()
export class TableUsageAdapter extends TableUsagePort {
  constructor(private readonly moduleRef: ModuleRef) {
    super();
  }

  public findUpcomingUsage(restaurantId: string, tableId: string): Promise<TableUsage> {
    const getTableUsage = this.moduleRef.get(GetTableUsageUseCase, { strict: false });
    return getTableUsage.execute({ restaurantId, tableId });
  }
}
