import { type MiddlewareConsumer, Module, type NestModule, StandardSchemaValidationPipe } from '@nestjs/common';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';

import { ReservationsModule } from '#modules/reservations/reservations.module.js';
import { RestaurantsModule } from '#modules/restaurants/restaurants.module.js';

import { HealthController } from './endpoints/health/health.controller.js';
import { MyReservationsController } from './endpoints/reservations/my-reservations.controller.js';
import { ReservationsController } from './endpoints/reservations/reservations.controller.js';
import { RestaurantsController } from './endpoints/restaurants/restaurants.controller.js';
import { ProblemDetailsFilter } from './errors/problem-details.filter.js';
import { ActionNameGuard } from './logging/action-name.guard.js';
import { RequestContextMiddleware } from './logging/request-context.middleware.js';
import { WideEventFieldsInterceptor } from './logging/wide-event-fields.interceptor.js';
import { ResponseValidationInterceptor } from './responses/response-validation.interceptor.js';

@Module({
  imports: [ReservationsModule, RestaurantsModule],
  controllers: [HealthController, ReservationsController, MyReservationsController, RestaurantsController],
  providers: [
    { provide: APP_GUARD, useClass: ActionNameGuard },
    { provide: APP_PIPE, useClass: StandardSchemaValidationPipe },
    { provide: APP_INTERCEPTOR, useClass: ResponseValidationInterceptor },
    { provide: APP_INTERCEPTOR, useClass: WideEventFieldsInterceptor },
    { provide: APP_FILTER, useClass: ProblemDetailsFilter },
  ],
})
export class HttpInterfaceModule implements NestModule {
  public configure(consumer: MiddlewareConsumer): void {
    consumer.apply(RequestContextMiddleware).forRoutes('*');
  }
}
