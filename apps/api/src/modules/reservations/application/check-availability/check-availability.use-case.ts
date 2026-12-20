import { Injectable } from '@nestjs/common';

import { toRestaurantTime } from '#modules/reservations/domain/bookable-restaurant.js';
import { chooseLeftOut } from '#modules/reservations/domain/policies/ignored-reservation.policy.js';
import { assertWithinOpenShift } from '#modules/reservations/domain/policies/open-shift.policy.js';
import { assertBookableTime } from '#modules/reservations/domain/policies/reservation-time.policy.js';
import { chooseTable } from '#modules/reservations/domain/policies/table-assignment.policy.js';
import { ReservationRepository } from '#modules/reservations/domain/ports/reservation-repository.port.js';
import { RestaurantCatalogPort } from '#modules/reservations/domain/ports/restaurant-catalog.port.js';
import { RestaurantNotFoundError } from '#modules/reservations/domain/reservation.errors.js';
import { PartySize } from '#modules/reservations/domain/value-objects/party-size.js';
import { TimeSlot } from '#modules/reservations/domain/value-objects/time-slot.js';
import { Clock } from '#shared/domain/clock.js';
import { DomainError } from '#shared/domain/domain-error.js';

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
  ) {}

  public async execute(query: CheckAvailabilityQuery): Promise<CheckAvailabilityResult> {
    const partySize = PartySize.of(query.partySize);

    const restaurant = await this.restaurants.findBookableRestaurant(query.restaurantId);
    if (!restaurant) throw new RestaurantNotFoundError(query.restaurantId);

    const start = toRestaurantTime(restaurant, query.date, query.time);

    try {
      assertBookableTime(start, this.clock.now(), restaurant.slotIntervalMinutes);
      assertWithinOpenShift(start, restaurant.shifts);

      const slot = TimeSlot.starting(start.toInstant(), restaurant.reservationDurationMinutes);
      const overlapping = await this.reservations.findActiveOverlapping(restaurant.id, slot);
      chooseTable({
        tables: restaurant.tables,
        partySize,
        zone: query.zone,
        busyTableIds: new Set(
          overlapping
            .filter((reservation) => !chooseLeftOut(query.actor, reservation, query.ignoreReservationId))
            .map((reservation) => reservation.tableId),
        ),
      });
    } catch (error) {
      if (error instanceof DomainError && isUnavailableReason(error.code)) {
        return { available: false, reason: error.code };
      }
      throw error;
    }

    return { available: true };
  }
}
