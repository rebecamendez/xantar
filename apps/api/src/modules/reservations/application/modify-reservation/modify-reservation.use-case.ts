import { Injectable } from '@nestjs/common';

import { toRestaurantTime } from '#modules/reservations/domain/bookable-restaurant.js';
import { assertMayModify } from '#modules/reservations/domain/policies/modification.policy.js';
import { assertWithinOpenShift } from '#modules/reservations/domain/policies/open-shift.policy.js';
import { assertBookableTime } from '#modules/reservations/domain/policies/reservation-time.policy.js';
import { chooseTable } from '#modules/reservations/domain/policies/table-assignment.policy.js';
import { ReservationRepository } from '#modules/reservations/domain/ports/reservation-repository.port.js';
import { RestaurantCatalogPort } from '#modules/reservations/domain/ports/restaurant-catalog.port.js';
import { ReservationNotFoundError, RestaurantNotFoundError } from '#modules/reservations/domain/reservation.errors.js';
import { PartySize } from '#modules/reservations/domain/value-objects/party-size.js';
import { TimeSlot } from '#modules/reservations/domain/value-objects/time-slot.js';
import { Clock } from '#shared/domain/clock.js';
import { DebugLogger } from '#shared/domain/debug-logger.js';
import { toLocal } from '#shared/domain/local-date-time.js';
import { UnitOfWork } from '#shared/domain/unit-of-work.js';

import type { ModifyReservationCommand, ModifyReservationResult } from './modify-reservation.command.js';

@Injectable()
export class ModifyReservationUseCase {
  constructor(
    private readonly reservations: ReservationRepository,
    private readonly restaurants: RestaurantCatalogPort,
    private readonly unitOfWork: UnitOfWork,
    private readonly clock: Clock,
    private readonly log: DebugLogger,
  ) {}

  public execute(command: ModifyReservationCommand): Promise<ModifyReservationResult> {
    return this.unitOfWork.run(async () => {
      const reservation = await this.reservations.findByIdForUpdate(command.restaurantId, command.reservationId);
      if (!reservation) throw new ReservationNotFoundError(command.reservationId);
      assertMayModify(command.actor, reservation, this.clock.now());
      const partySize = PartySize.of(command.partySize);

      const restaurant = await this.restaurants.findBookableRestaurant(command.restaurantId);
      if (!restaurant) throw new RestaurantNotFoundError(command.restaurantId);

      const { date } = toLocal(reservation.slot.start, restaurant.timeZone);
      const start = toRestaurantTime(restaurant, date, command.time);
      assertBookableTime(start, this.clock.now(), restaurant.slotIntervalMinutes);
      assertWithinOpenShift(start, restaurant.shifts);

      const slot = TimeSlot.starting(start.toInstant(), restaurant.reservationDurationMinutes);
      const overlapping = await this.reservations.findActiveOverlapping(restaurant.id, slot);
      const table = chooseTable({
        tables: restaurant.tables,
        partySize,
        busyTableIds: new Set(overlapping.filter((other) => other.id !== reservation.id).map((other) => other.tableId)),
      });
      this.log.debug('Table chosen', { tableId: table.id });

      const modified = reservation.modify({ partySize, slot, tableId: table.id });
      await this.reservations.save(modified);

      return {
        reservationId: modified.id,
        tableCode: table.code,
        status: modified.status,
        startsAt: modified.slot.start,
        endsAt: modified.slot.end,
        timeZone: restaurant.timeZone,
      };
    });
  }
}
