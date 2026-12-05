import { Module } from '@nestjs/common';

import { GetRestaurantUseCase } from './application/get-restaurant/get-restaurant.use-case.js';
import { RestaurantRepository } from './domain/ports/restaurant-repository.port.js';
import { PrismaRestaurantRepository } from './infrastructure/postgres/prisma-restaurant.repository.js';

@Module({
  providers: [GetRestaurantUseCase, { provide: RestaurantRepository, useClass: PrismaRestaurantRepository }],
  exports: [GetRestaurantUseCase],
})
export class RestaurantsModule {}
