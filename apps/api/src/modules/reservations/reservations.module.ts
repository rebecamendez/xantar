import { Module } from '@nestjs/common';

import { CustomersModule } from '#modules/customers/customers.module.js';
import { RestaurantsModule } from '#modules/restaurants/restaurants.module.js';

import { CancelReservationUseCase } from './application/cancel-reservation/cancel-reservation.use-case.js';
import { CheckAvailabilityUseCase } from './application/check-availability/check-availability.use-case.js';
import { CreateReservationUseCase } from './application/create-reservation/create-reservation.use-case.js';
import { ListMyReservationsUseCase } from './application/list-my-reservations/list-my-reservations.use-case.js';
import { MarkNoShowUseCase } from './application/mark-no-show/mark-no-show.use-case.js';
import { NoShowHistoryPort } from './domain/ports/no-show-history.port.js';
import { ReservationRepository } from './domain/ports/reservation-repository.port.js';
import { RestaurantCatalogPort } from './domain/ports/restaurant-catalog.port.js';
import { NoShowHistoryAdapter } from './infrastructure/no-show-history.adapter.js';
import { PrismaReservationRepository } from './infrastructure/postgres/prisma-reservation.repository.js';
import { RestaurantCatalogAdapter } from './infrastructure/restaurant-catalog.adapter.js';

@Module({
  imports: [RestaurantsModule, CustomersModule],
  providers: [
    CancelReservationUseCase,
    CheckAvailabilityUseCase,
    CreateReservationUseCase,
    ListMyReservationsUseCase,
    MarkNoShowUseCase,
    { provide: ReservationRepository, useClass: PrismaReservationRepository },
    { provide: RestaurantCatalogPort, useClass: RestaurantCatalogAdapter },
    { provide: NoShowHistoryPort, useClass: NoShowHistoryAdapter },
  ],
  exports: [
    CancelReservationUseCase,
    CheckAvailabilityUseCase,
    CreateReservationUseCase,
    ListMyReservationsUseCase,
    MarkNoShowUseCase,
  ],
})
export class ReservationsModule {}
