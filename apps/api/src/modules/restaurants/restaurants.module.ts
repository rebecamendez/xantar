import { Module } from '@nestjs/common';

import { AddShiftUseCase } from './application/add-shift/add-shift.use-case.js';
import { AddTableUseCase } from './application/add-table/add-table.use-case.js';
import { GetRestaurantUseCase } from './application/get-restaurant/get-restaurant.use-case.js';
import { RemoveShiftUseCase } from './application/remove-shift/remove-shift.use-case.js';
import { RemoveTableUseCase } from './application/remove-table/remove-table.use-case.js';
import { UpdateTableUseCase } from './application/update-table/update-table.use-case.js';
import { RestaurantRepository } from './domain/ports/restaurant-repository.port.js';
import { TableUsagePort } from './domain/ports/table-usage.port.js';
import { PrismaRestaurantRepository } from './infrastructure/postgres/prisma-restaurant.repository.js';
import { TableUsageAdapter } from './infrastructure/table-usage.adapter.js';

@Module({
  providers: [
    GetRestaurantUseCase,
    AddShiftUseCase,
    RemoveShiftUseCase,
    AddTableUseCase,
    UpdateTableUseCase,
    RemoveTableUseCase,
    { provide: RestaurantRepository, useClass: PrismaRestaurantRepository },
    { provide: TableUsagePort, useClass: TableUsageAdapter },
  ],
  exports: [
    GetRestaurantUseCase,
    AddShiftUseCase,
    RemoveShiftUseCase,
    AddTableUseCase,
    UpdateTableUseCase,
    RemoveTableUseCase,
  ],
})
export class RestaurantsModule {}
