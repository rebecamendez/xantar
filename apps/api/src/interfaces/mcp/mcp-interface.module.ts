import { Authenticate } from '@nestjs/authentication';
import { Module } from '@nestjs/common';
import { McpModule } from '@nestjs/mcp';
import { ApiExcludeController } from '@nestjs/swagger';

import { ReservationsModule } from '../../modules/reservations/reservations.module.js';
import { JwtUserProvider } from '../auth/authentication/providers/jwt-user.provider.js';
import { ServiceAccountKeyProvider } from '../auth/authentication/providers/service-account-key.provider.js';
import { ReservationsTool } from './tools/reservations/reservations.tool.js';

@Module({
  imports: [
    McpModule.forRoot({
      name: 'xantar',
      version: '0.1.0',
      title: 'Xantar',
      instructions: 'Restaurant reservations. Dates and times are local to each restaurant.',
      include: [McpInterfaceModule],
      // MCP describes itself through tools/list, so the endpoint stays out of the OpenAPI contract.
      decorators: [Authenticate({ providers: [JwtUserProvider, ServiceAccountKeyProvider] }), ApiExcludeController()],
    }),
    ReservationsModule,
  ],
  providers: [ReservationsTool],
})
export class McpInterfaceModule {}
