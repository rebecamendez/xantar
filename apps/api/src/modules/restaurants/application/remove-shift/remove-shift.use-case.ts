import { Injectable } from '@nestjs/common';

import { RestaurantRepository } from '#modules/restaurants/domain/ports/restaurant-repository.port.js';
import { ShiftNotFoundError } from '#modules/restaurants/domain/restaurant.errors.js';

import type { RemoveShiftCommand, RemoveShiftResult } from './remove-shift.command.js';

@Injectable()
export class RemoveShiftUseCase {
  constructor(private readonly restaurants: RestaurantRepository) {}

  public async execute(command: RemoveShiftCommand): Promise<RemoveShiftResult> {
    const removed = await this.restaurants.removeShift(command.restaurantId, command.shiftId);
    if (!removed) throw new ShiftNotFoundError(command.shiftId);

    return { id: command.shiftId };
  }
}
