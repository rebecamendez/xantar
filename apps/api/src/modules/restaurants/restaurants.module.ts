import { Module } from '@nestjs/common';

import { AddShiftUseCase } from './application/add-shift/add-shift.use-case.js';
import { GetRestaurantUseCase } from './application/get-restaurant/get-restaurant.use-case.js';
import { RemoveShiftUseCase } from './application/remove-shift/remove-shift.use-case.js';
import { RestaurantRepository } from './domain/ports/restaurant-repository.port.js';
import { PrismaRestaurantRepository } from './infrastructure/postgres/prisma-restaurant.repository.js';

@Module({
  providers: [
    GetRestaurantUseCase,
    AddShiftUseCase,
    RemoveShiftUseCase,
    { provide: RestaurantRepository, useClass: PrismaRestaurantRepository },
  ],
  exports: [GetRestaurantUseCase, AddShiftUseCase, RemoveShiftUseCase],
})
export class RestaurantsModule {}
