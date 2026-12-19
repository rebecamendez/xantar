import { Injectable } from '@nestjs/common';

import { assertShiftFits } from '#modules/restaurants/domain/policies/shift.policy.js';
import { RestaurantRepository } from '#modules/restaurants/domain/ports/restaurant-repository.port.js';
import { RestaurantNotFoundError } from '#modules/restaurants/domain/restaurant.errors.js';
import { IdGenerator } from '#shared/domain/id-generator.js';

import type { AddShiftCommand, AddShiftResult } from './add-shift.command.js';

@Injectable()
export class AddShiftUseCase {
  constructor(
    private readonly restaurants: RestaurantRepository,
    private readonly ids: IdGenerator,
  ) {}

  public async execute(command: AddShiftCommand): Promise<AddShiftResult> {
    const restaurant = await this.restaurants.findById(command.restaurantId);
    if (!restaurant) throw new RestaurantNotFoundError(command.restaurantId);

    const { weekday, opensAt, closesAt } = command;
    assertShiftFits(restaurant.shifts, { weekday, opensAt, closesAt });

    const shift = { id: this.ids.next(), weekday, opensAt, closesAt };
    await this.restaurants.addShift(restaurant.id, shift);
    return shift;
  }
}
