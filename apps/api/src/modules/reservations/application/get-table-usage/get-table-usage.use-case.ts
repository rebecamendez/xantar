import { Injectable } from '@nestjs/common';

import { ReservationRepository } from '#modules/reservations/domain/ports/reservation-repository.port.js';
import { Clock } from '#shared/domain/clock.js';

import type { GetTableUsageQuery, GetTableUsageResult } from './get-table-usage.query.js';

@Injectable()
export class GetTableUsageUseCase {
  constructor(
    private readonly reservations: ReservationRepository,
    private readonly clock: Clock,
  ) {}

  public async execute(query: GetTableUsageQuery): Promise<GetTableUsageResult> {
    const upcoming = await this.reservations.findActiveOfTableEndingAfter(
      query.restaurantId,
      query.tableId,
      this.clock.now(),
    );
    return {
      reservations: upcoming.length,
      largestPartySize: Math.max(0, ...upcoming.map((reservation) => reservation.partySize.value)),
    };
  }
}
