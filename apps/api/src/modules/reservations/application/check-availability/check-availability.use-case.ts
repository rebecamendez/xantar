import { Injectable } from '@nestjs/common';

import { Clock } from '../../../../shared/domain/clock.js';
import { DebugLogger } from '../../../../shared/domain/debug-logger.js';
import { DomainError } from '../../../../shared/domain/domain-error.js';
import { toRestaurantTime } from '../../domain/bookable-restaurant.js';
import { assertWithinOpenShift } from '../../domain/policies/open-shift.policy.js';
import { assertBookableTime } from '../../domain/policies/reservation-time.policy.js';
import { chooseTable } from '../../domain/policies/table-assignment.policy.js';
import { ReservationRepository } from '../../domain/ports/reservation-repository.port.js';
import { RestaurantCatalogPort } from '../../domain/ports/restaurant-catalog.port.js';
import { RestaurantNotFoundError } from '../../domain/reservation.errors.js';
import { PartySize } from '../../domain/value-objects/party-size.js';
import { TimeSlot } from '../../domain/value-objects/time-slot.js';
import {
  type CheckAvailabilityQuery,
  type CheckAvailabilityResult,
  UNAVAILABLE_REASONS,
  type UnavailableReason,
} from './check-availability.query.js';

function isUnavailableReason(code: string): code is UnavailableReason {
  return (UNAVAILABLE_REASONS as readonly string[]).includes(code);
}

@Injectable()
export class CheckAvailabilityUseCase {
  constructor(
    private readonly reservations: ReservationRepository,
    private readonly restaurants: RestaurantCatalogPort,
    private readonly clock: Clock,
    private readonly log: DebugLogger,
  ) {}

  public async execute(query: CheckAvailabilityQuery): Promise<CheckAvailabilityResult> {
    const partySize = PartySize.of(query.partySize);

    const restaurant = await this.restaurants.findBookableRestaurant(query.restaurantId);
    if (!restaurant) throw new RestaurantNotFoundError(query.restaurantId);

    const start = toRestaurantTime(restaurant, query.date, query.time);

    // The same checks as creating a reservation: a refusal that means "no table then" is an answer, not an error.
    try {
      assertBookableTime(start, this.clock.now(), restaurant.slotIntervalMinutes);
      assertWithinOpenShift(start, restaurant.shifts);

      const slot = TimeSlot.starting(start.toInstant(), restaurant.reservationDurationMinutes);
      const overlapping = await this.reservations.findActiveOverlapping(restaurant.id, slot);
      chooseTable({
        tables: restaurant.tables,
        partySize,
        zone: query.zone,
        busyTableIds: new Set(overlapping.map((reservation) => reservation.tableId)),
      });
    } catch (error) {
      if (error instanceof DomainError && isUnavailableReason(error.code)) {
        this.log.debug('No table available', { unavailableReason: error.code });
        return { available: false, reason: error.code };
      }
      throw error;
    }

    return { available: true };
  }
}
