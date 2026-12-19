import { Authenticate } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { Module } from '@nestjs/common';
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { McpModule } from '@nestjs/mcp';
import { ApiExcludeController } from '@nestjs/swagger';

import { ReservationsModule } from '#modules/reservations/reservations.module.js';
import { RestaurantsModule } from '#modules/restaurants/restaurants.module.js';

import { JwtUserProvider } from '../auth/authentication/providers/jwt-user.provider.js';
import { ServiceAccountKeyProvider } from '../auth/authentication/providers/service-account-key.provider.js';
import { ToolCallEventInterceptor } from './logging/tool-call-event.interceptor.js';
import { ToolCallNameGuard } from './logging/tool-call-name.guard.js';
import { ReservationsTool } from './tools/reservations/reservations.tool.js';
import { RestaurantsTool } from './tools/restaurants/restaurants.tool.js';

@Module({
  imports: [
    McpModule.forRoot({
      name: 'xantar',
      version: '0.1.0',
      title: 'Xantar',
      instructions: 'Restaurant reservations. Dates and times are local to each restaurant.',
      include: [McpInterfaceModule],
      // MCP describes itself through tools/list, so the endpoint stays out of the OpenAPI contract.
      // The endpoint is only the transport: each tool declares its own `@Can`, so the controller opens no check of its own.
      decorators: [
        Authenticate({ providers: [JwtUserProvider, ServiceAccountKeyProvider] }),
        Can.Anyone(),
        ApiExcludeController(),
      ],
    }),
    ReservationsModule,
    RestaurantsModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: ToolCallNameGuard },
    { provide: APP_INTERCEPTOR, useClass: ToolCallEventInterceptor },
    ReservationsTool,
    RestaurantsTool,
  ],
})
export class McpInterfaceModule {}
