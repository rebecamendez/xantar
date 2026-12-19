import { Injectable } from '@nestjs/common';

import { assertTableUnused } from '#modules/restaurants/domain/policies/table.policy.js';
import { RestaurantRepository } from '#modules/restaurants/domain/ports/restaurant-repository.port.js';
import { TableUsagePort } from '#modules/restaurants/domain/ports/table-usage.port.js';
import { RestaurantNotFoundError, TableNotFoundError } from '#modules/restaurants/domain/restaurant.errors.js';

import type { RemoveTableCommand, RemoveTableResult } from './remove-table.command.js';

@Injectable()
export class RemoveTableUseCase {
  constructor(
    private readonly restaurants: RestaurantRepository,
    private readonly tableUsage: TableUsagePort,
  ) {}

  public async execute(command: RemoveTableCommand): Promise<RemoveTableResult> {
    const restaurant = await this.restaurants.findById(command.restaurantId);
    if (!restaurant) throw new RestaurantNotFoundError(command.restaurantId);
    if (!restaurant.tables.some((table) => table.id === command.tableId)) throw new TableNotFoundError(command.tableId);

    assertTableUnused(await this.tableUsage.findUpcomingUsage(restaurant.id, command.tableId));

    await this.restaurants.removeTable(restaurant.id, command.tableId);
    return { id: command.tableId };
  }
}
