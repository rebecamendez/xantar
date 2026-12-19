import { Module } from '@nestjs/common';

import { AddShiftUseCase } from './application/add-shift/add-shift.use-case.js';
import { AddTableUseCase } from './application/add-table/add-table.use-case.js';
import { GetRestaurantUseCase } from './application/get-restaurant/get-restaurant.use-case.js';
import { GetRestaurantSetupUseCase } from './application/get-restaurant-setup/get-restaurant-setup.use-case.js';
import { RemoveShiftUseCase } from './application/remove-shift/remove-shift.use-case.js';
import { RemoveTableUseCase } from './application/remove-table/remove-table.use-case.js';
import { UpdateTableUseCase } from './application/update-table/update-table.use-case.js';
import { RestaurantRepository } from './domain/ports/restaurant-repository.port.js';
import { PrismaRestaurantRepository } from './infrastructure/postgres/prisma-restaurant.repository.js';

@Module({
  providers: [
    GetRestaurantUseCase,
    GetRestaurantSetupUseCase,
    AddShiftUseCase,
    RemoveShiftUseCase,
    AddTableUseCase,
    UpdateTableUseCase,
    RemoveTableUseCase,
    { provide: RestaurantRepository, useClass: PrismaRestaurantRepository },
  ],
  exports: [
    GetRestaurantUseCase,
    GetRestaurantSetupUseCase,
    AddShiftUseCase,
    RemoveShiftUseCase,
    AddTableUseCase,
    UpdateTableUseCase,
    RemoveTableUseCase,
  ],
})
export class RestaurantsModule {}
