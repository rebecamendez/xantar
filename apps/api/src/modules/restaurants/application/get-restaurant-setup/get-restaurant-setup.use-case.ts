import { Injectable } from '@nestjs/common';

import { RestaurantRepository } from '#modules/restaurants/domain/ports/restaurant-repository.port.js';
import { RestaurantNotFoundError } from '#modules/restaurants/domain/restaurant.errors.js';

import type { GetRestaurantSetupQuery, GetRestaurantSetupResult } from './get-restaurant-setup.query.js';

@Injectable()
export class GetRestaurantSetupUseCase {
  constructor(private readonly restaurants: RestaurantRepository) {}

  public async execute(query: GetRestaurantSetupQuery): Promise<GetRestaurantSetupResult> {
    const restaurant = await this.restaurants.findById(query.restaurantId);
    if (!restaurant) throw new RestaurantNotFoundError(query.restaurantId);

    return {
      id: restaurant.id,
      name: restaurant.name,
      timeZone: restaurant.timeZone.value,
      shifts: restaurant.shifts.map(({ id, weekday, opensAt, closesAt }) => ({ id, weekday, opensAt, closesAt })),
      tables: restaurant.tables.map(({ id, code, capacity, zone }) => ({ id, code, capacity, zone })),
    };
  }
}
