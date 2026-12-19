import { Injectable } from '@nestjs/common';

import type { BookableRestaurant } from '#modules/reservations/domain/bookable-restaurant.js';
import { ReservationRepository } from '#modules/reservations/domain/ports/reservation-repository.port.js';
import { RestaurantCatalogPort } from '#modules/reservations/domain/ports/restaurant-catalog.port.js';
import type { Reservation } from '#modules/reservations/domain/reservation.js';
import { toLocal } from '#shared/domain/local-date-time.js';

import type { ListMyReservationsQuery, ListMyReservationsResult, MyReservation } from './list-my-reservations.query.js';

@Injectable()
export class ListMyReservationsUseCase {
  constructor(
    private readonly reservations: ReservationRepository,
    private readonly catalog: RestaurantCatalogPort,
  ) {}

  public async execute(query: ListMyReservationsQuery): Promise<ListMyReservationsResult> {
    const mine = await this.reservations.findByCustomer(query.customerId);
    const restaurantIds = [...new Set(mine.map((reservation) => reservation.restaurantId))];
    const found = await Promise.all(restaurantIds.map((id) => this.catalog.findBookableRestaurant(id)));
    const restaurants = new Map(
      found.flatMap((restaurant) => (restaurant ? [[restaurant.id, restaurant] as const] : [])),
    );

    const items = mine.flatMap((reservation): MyReservation[] => {
      const restaurant = restaurants.get(reservation.restaurantId);
      const table = restaurant?.tables.find((each) => each.id === reservation.tableId);
      if (!restaurant || !table) return [];
      return [toItem(reservation, restaurant, table)];
    });
    return { reservations: items };
  }
}

function toItem(
  reservation: Reservation,
  restaurant: BookableRestaurant,
  table: BookableRestaurant['tables'][number],
): MyReservation {
  const { date, time } = toLocal(reservation.slot.start, restaurant.timeZone);
  return {
    reservationId: reservation.id,
    restaurantId: restaurant.id,
    restaurantName: restaurant.name,
    date,
    time,
    partySize: reservation.partySize.value,
    status: reservation.status,
    tableCode: table.code,
    zone: table.zone,
  };
}
