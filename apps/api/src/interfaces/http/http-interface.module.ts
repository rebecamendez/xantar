import { Module, ValidationPipe } from '@nestjs/common';
import { APP_FILTER, APP_PIPE } from '@nestjs/core';

import { ReservationsModule } from '../../modules/reservations/reservations.module.js';
import { HealthController } from './health/health.controller.js';
import { ProblemDetailsFilter } from './problem-details.filter.js';
import { ReservationsController } from './reservations/reservations.controller.js';

@Module({
  imports: [ReservationsModule],
  controllers: [HealthController, ReservationsController],
  providers: [
    {
      provide: APP_PIPE,
      useValue: new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
    },
    { provide: APP_FILTER, useClass: ProblemDetailsFilter },
  ],
})
export class HttpInterfaceModule {}
