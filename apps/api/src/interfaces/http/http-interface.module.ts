import { Module, StandardSchemaValidationPipe } from '@nestjs/common';
import { APP_FILTER, APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';

import { ReservationsModule } from '../../modules/reservations/reservations.module.js';
import { HealthController } from './endpoints/health/health.controller.js';
import { ReservationsController } from './endpoints/reservations/reservations.controller.js';
import { ProblemDetailsFilter } from './errors/problem-details.filter.js';
import { ResponseValidationInterceptor } from './responses/response-validation.interceptor.js';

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
