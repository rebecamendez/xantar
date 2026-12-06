import { Module, StandardSchemaValidationPipe } from '@nestjs/common';
import { APP_FILTER, APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';

import { ReservationsModule } from '../../modules/reservations/reservations.module.js';
import { HealthController } from './health/health.controller.js';
import { ProblemDetailsFilter } from './problem-details.filter.js';
import { ReservationsController } from './reservations/reservations.controller.js';
import { ResponseValidationInterceptor } from './response-validation.interceptor.js';

@Module({
  imports: [ReservationsModule],
  controllers: [HealthController, ReservationsController],
  providers: [
    { provide: APP_PIPE, useClass: StandardSchemaValidationPipe },
    { provide: APP_INTERCEPTOR, useClass: ResponseValidationInterceptor },
    { provide: APP_FILTER, useClass: ProblemDetailsFilter },
  ],
})
export class HttpInterfaceModule {}
