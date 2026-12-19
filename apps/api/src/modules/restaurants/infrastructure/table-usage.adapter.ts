import { Injectable, type OnModuleInit } from '@nestjs/common';
import { ModuleRef } from '@nestjs/core';

import { GetTableUsageUseCase } from '#modules/reservations/application/get-table-usage/get-table-usage.use-case.js';

import { TableUsagePort } from '../domain/ports/table-usage.port.js';
import type { TableUsage } from '../domain/table-usage.js';

/** Looks the use case up at startup: importing its module would close a circle. */
@Injectable()
export class TableUsageAdapter extends TableUsagePort implements OnModuleInit {
  private getTableUsage?: GetTableUsageUseCase;

  constructor(private readonly moduleRef: ModuleRef) {
    super();
  }

  public onModuleInit(): void {
    this.getTableUsage = this.moduleRef.get(GetTableUsageUseCase, { strict: false });
  }

  public findUpcomingUsage(restaurantId: string, tableId: string): Promise<TableUsage> {
    if (!this.getTableUsage) throw new Error('TableUsageAdapter used before the app started.');
    return this.getTableUsage.execute({ restaurantId, tableId });
  }
}
