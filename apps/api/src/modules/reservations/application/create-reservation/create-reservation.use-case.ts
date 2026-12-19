import { Injectable } from '@nestjs/common';

import { toRestaurantTime } from '#modules/reservations/domain/bookable-restaurant.js';
import { assertCustomerCanBook } from '#modules/reservations/domain/policies/no-show.policy.js';
import { assertWithinOpenShift } from '#modules/reservations/domain/policies/open-shift.policy.js';
import { assertMayActFor } from '#modules/reservations/domain/policies/reservation-ownership.policy.js';
import { assertBookableTime } from '#modules/reservations/domain/policies/reservation-time.policy.js';
import { chooseTable } from '#modules/reservations/domain/policies/table-assignment.policy.js';
import { NoShowHistoryPort } from '#modules/reservations/domain/ports/no-show-history.port.js';
import { ReservationRepository } from '#modules/reservations/domain/ports/reservation-repository.port.js';
import { RestaurantCatalogPort } from '#modules/reservations/domain/ports/restaurant-catalog.port.js';
import { CustomerNotFoundError, RestaurantNotFoundError } from '#modules/reservations/domain/reservation.errors.js';
import { Reservation } from '#modules/reservations/domain/reservation.js';
import { PartySize } from '#modules/reservations/domain/value-objects/party-size.js';
import { TimeSlot } from '#modules/reservations/domain/value-objects/time-slot.js';
import { Clock } from '#shared/domain/clock.js';
import { DebugLogger } from '#shared/domain/debug-logger.js';
import { IdGenerator } from '#shared/domain/id-generator.js';

import type { CreateReservationCommand, CreateReservationResult } from './create-reservation.command.js';

@Injectable()
export class CreateReservationUseCase {
  constructor(
    private readonly reservations: ReservationRepository,
    private readonly restaurants: RestaurantCatalogPort,
    private readonly noShowHistory: NoShowHistoryPort,
    private readonly clock: Clock,
    private readonly ids: IdGenerator,
    private readonly log: DebugLogger,
  ) {}

  public async execute(command: CreateReservationCommand): Promise<CreateReservationResult> {
    assertMayActFor(command.actor, command.customerId);
    const partySize = PartySize.of(command.partySize);

    const restaurant = await this.restaurants.findBookableRestaurant(command.restaurantId);
    if (!restaurant) throw new RestaurantNotFoundError(command.restaurantId);

    const start = toRestaurantTime(restaurant, command.date, command.time);
    assertBookableTime(start, this.clock.now(), restaurant.slotIntervalMinutes);
    assertWithinOpenShift(start, restaurant.shifts);

    const noShowCount = await this.noShowHistory.findNoShowCount(command.customerId);
    if (noShowCount === null) throw new CustomerNotFoundError(command.customerId);
    assertCustomerCanBook(noShowCount, restaurant.noShowThreshold);

    const slot = TimeSlot.starting(start.toInstant(), restaurant.reservationDurationMinutes);
    const overlapping = await this.reservations.findActiveOverlapping(restaurant.id, slot);
    const table = chooseTable({
      tables: restaurant.tables,
      partySize,
      zone: command.zone,
      busyTableIds: new Set(overlapping.map((reservation) => reservation.tableId)),
    });
    this.log.debug('Table chosen', { tableId: table.id });

    const reservation = Reservation.create({
      id: this.ids.next(),
      restaurantId: restaurant.id,
      tableId: table.id,
      customerId: command.customerId,
      partySize,
      slot,
    });
    await this.reservations.save(reservation);

    return {
      reservationId: reservation.id,
      tableCode: table.code,
      status: reservation.status,
      startsAt: reservation.slot.start,
      endsAt: reservation.slot.end,
      timeZone: restaurant.timeZone,
    };
  }
}
