import { Injectable } from '@nestjs/common';

import { GetRestaurantUseCase } from '#modules/restaurants/application/get-restaurant/get-restaurant.use-case.js';

import type { BookableRestaurant } from '../domain/bookable-restaurant.js';
import { RestaurantCatalogPort } from '../domain/ports/restaurant-catalog.port.js';

@Injectable()
export class RestaurantCatalogAdapter extends RestaurantCatalogPort {
  constructor(private readonly getRestaurant: GetRestaurantUseCase) {
    super();
  }

  public async findBookableRestaurant(restaurantId: string): Promise<BookableRestaurant | null> {
    const restaurant = await this.getRestaurant.execute({ restaurantId });
    if (!restaurant) return null;

    return {
      id: restaurant.id,
      name: restaurant.name,
      timeZone: restaurant.timeZone,
      reservationDurationMinutes: restaurant.reservationDurationMinutes,
      slotIntervalMinutes: restaurant.slotIntervalMinutes,
      noShowThreshold: restaurant.noShowThreshold,
      shifts: restaurant.shifts.map((shift) => ({
        weekday: shift.weekday,
        opensAt: Temporal.PlainTime.from(shift.opensAt),
        closesAt: Temporal.PlainTime.from(shift.closesAt),
      })),
      tables: restaurant.tables,
    };
  }
}
