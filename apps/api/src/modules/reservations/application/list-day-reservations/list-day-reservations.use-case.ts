import { Injectable } from '@nestjs/common';

import { toRestaurantTime } from '#modules/reservations/domain/bookable-restaurant.js';
import { CustomerContactsPort } from '#modules/reservations/domain/ports/customer-contacts.port.js';
import { ReservationRepository } from '#modules/reservations/domain/ports/reservation-repository.port.js';
import { RestaurantCatalogPort } from '#modules/reservations/domain/ports/restaurant-catalog.port.js';
import { RestaurantNotFoundError } from '#modules/reservations/domain/reservation.errors.js';
import { toLocal } from '#shared/domain/local-date-time.js';

import type {
  DayReservation,
  ListDayReservationsQuery,
  ListDayReservationsResult,
} from './list-day-reservations.query.js';

@Injectable()
export class ListDayReservationsUseCase {
  constructor(
    private readonly reservations: ReservationRepository,
    private readonly catalog: RestaurantCatalogPort,
    private readonly contacts: CustomerContactsPort,
  ) {}

  public async execute(query: ListDayReservationsQuery): Promise<ListDayReservationsResult> {
    const restaurant = await this.catalog.findBookableRestaurant(query.restaurantId);
    if (!restaurant) throw new RestaurantNotFoundError(query.restaurantId);

    const dayStart = toRestaurantTime(restaurant, query.date, '00:00');
    const day = await this.reservations.findStartingBetween(
      restaurant.id,
      dayStart.toInstant(),
      dayStart.add({ days: 1 }).toInstant(),
    );
    const customers = new Map(
      (await this.contacts.findContacts([...new Set(day.map((reservation) => reservation.customerId))])).map(
        (customer) => [customer.id, customer] as const,
      ),
    );

    const items = day.flatMap((reservation): DayReservation[] => {
      const table = restaurant.tables.find((each) => each.id === reservation.tableId);
      const customer = customers.get(reservation.customerId);
      if (!table || !customer) return [];
      return [
        {
          reservationId: reservation.id,
          time: toLocal(reservation.slot.start, restaurant.timeZone).time,
          partySize: reservation.partySize.value,
          status: reservation.status,
          tableCode: table.code,
          zone: table.zone,
          customerName: customer.name,
          customerPhone: customer.phone,
          customerNoShowCount: customer.noShowCount,
        },
      ];
    });
    return { date: query.date, noShowThreshold: restaurant.noShowThreshold, reservations: items };
  }
}
