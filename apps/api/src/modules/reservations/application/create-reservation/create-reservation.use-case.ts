import { Injectable } from '@nestjs/common';

import { Clock } from '../../../../shared/domain/clock.js';
import { DebugLogger } from '../../../../shared/domain/debug-logger.js';
import { IdGenerator } from '../../../../shared/domain/id-generator.js';
import { toRestaurantTime } from '../../domain/bookable-restaurant.js';
import { assertCustomerCanBook } from '../../domain/policies/no-show.policy.js';
import { assertWithinOpenShift } from '../../domain/policies/open-shift.policy.js';
import { assertMayActFor } from '../../domain/policies/reservation-ownership.policy.js';
import { assertBookableTime } from '../../domain/policies/reservation-time.policy.js';
import { chooseTable } from '../../domain/policies/table-assignment.policy.js';
import { NoShowHistoryPort } from '../../domain/ports/no-show-history.port.js';
import { ReservationRepository } from '../../domain/ports/reservation-repository.port.js';
import { RestaurantCatalogPort } from '../../domain/ports/restaurant-catalog.port.js';
import { CustomerNotFoundError, RestaurantNotFoundError } from '../../domain/reservation.errors.js';
import { Reservation } from '../../domain/reservation.js';
import { PartySize } from '../../domain/value-objects/party-size.js';
import { TimeSlot } from '../../domain/value-objects/time-slot.js';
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
