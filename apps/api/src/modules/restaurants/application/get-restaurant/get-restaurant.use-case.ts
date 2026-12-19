import { Injectable } from '@nestjs/common';

import { RestaurantRepository } from '#modules/restaurants/domain/ports/restaurant-repository.port.js';

import type { GetRestaurantQuery, GetRestaurantResult } from './get-restaurant.query.js';

@Injectable()
export class GetRestaurantUseCase {
  constructor(private readonly restaurants: RestaurantRepository) {}

  public async execute(query: GetRestaurantQuery): Promise<GetRestaurantResult | null> {
    const restaurant = await this.restaurants.findById(query.restaurantId);
    if (!restaurant) return null;

    return {
      id: restaurant.id,
      name: restaurant.name,
      timeZone: restaurant.timeZone.value,
      reservationDurationMinutes: restaurant.reservationDurationMinutes,
      slotIntervalMinutes: restaurant.slotIntervalMinutes,
      noShowThreshold: restaurant.noShowThreshold,
      shifts: restaurant.shifts.map(({ weekday, opensAt, closesAt }) => ({ weekday, opensAt, closesAt })),
      tables: restaurant.tables.map(({ id, code, capacity, zone }) => ({ id, code, capacity, zone })),
    };
  }
}
