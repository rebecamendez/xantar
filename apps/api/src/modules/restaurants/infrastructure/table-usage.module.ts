import { Global, Module } from '@nestjs/common';

import { ReservationsModule } from '#modules/reservations/reservations.module.js';

import { TableUsagePort } from '../domain/ports/table-usage.port.js';
import { TableUsageAdapter } from './table-usage.adapter.js';

/** Global and imported by the app, so `RestaurantsModule` never imports `ReservationsModule`. */
@Global()
@Module({
  imports: [ReservationsModule],
  providers: [{ provide: TableUsagePort, useClass: TableUsageAdapter }],
  exports: [TableUsagePort],
})
export class TableUsageModule {}
