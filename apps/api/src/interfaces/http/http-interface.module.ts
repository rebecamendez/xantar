import {
  Module,
  type NestInterceptor,
  StandardSchemaSerializerInterceptor,
  StandardSchemaValidationPipe,
} from '@nestjs/common';
import { APP_FILTER, APP_INTERCEPTOR, APP_PIPE, Reflector } from '@nestjs/core';

import { ReservationsModule } from '../../modules/reservations/reservations.module.js';
import { AppConfig } from '../../shared/config/app-config.js';
import { HealthController } from './health/health.controller.js';
import { ProblemDetailsFilter } from './problem-details.filter.js';
import { ReservationsController } from './reservations/reservations.controller.js';

const NO_RESPONSE_VALIDATION: NestInterceptor = { intercept: (_context, next) => next.handle() };

@Module({
  imports: [ReservationsModule],
  controllers: [HealthController, ReservationsController],
  providers: [
    { provide: APP_PIPE, useClass: StandardSchemaValidationPipe },
    {
      provide: APP_INTERCEPTOR,
      inject: [AppConfig, Reflector],
      useFactory: (config: AppConfig, reflector: Reflector): NestInterceptor =>
        config.responseValidationEnabled ? new StandardSchemaSerializerInterceptor(reflector) : NO_RESPONSE_VALIDATION,
    },
    { provide: APP_FILTER, useClass: ProblemDetailsFilter },
  ],
})
export class HttpInterfaceModule {}
