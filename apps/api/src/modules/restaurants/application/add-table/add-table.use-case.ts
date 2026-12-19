import { Injectable } from '@nestjs/common';

import { assertTableCodeFree } from '#modules/restaurants/domain/policies/table.policy.js';
import { RestaurantRepository } from '#modules/restaurants/domain/ports/restaurant-repository.port.js';
import { RestaurantNotFoundError } from '#modules/restaurants/domain/restaurant.errors.js';
import { IdGenerator } from '#shared/domain/id-generator.js';

import type { AddTableCommand, AddTableResult } from './add-table.command.js';

@Injectable()
export class AddTableUseCase {
  constructor(
    private readonly restaurants: RestaurantRepository,
    private readonly ids: IdGenerator,
  ) {}

  public async execute(command: AddTableCommand): Promise<AddTableResult> {
    const restaurant = await this.restaurants.findById(command.restaurantId);
    if (!restaurant) throw new RestaurantNotFoundError(command.restaurantId);

    const { code, capacity, zone } = command;
    assertTableCodeFree(restaurant.tables, code);

    const table = { id: this.ids.next(), code, capacity, zone };
    await this.restaurants.addTable(restaurant.id, table);
    return table;
  }
}
