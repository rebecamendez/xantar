import { Injectable } from '@nestjs/common';

import { assertTableCodeFree, assertTableHolds } from '#modules/restaurants/domain/policies/table.policy.js';
import { RestaurantRepository } from '#modules/restaurants/domain/ports/restaurant-repository.port.js';
import { TableUsagePort } from '#modules/restaurants/domain/ports/table-usage.port.js';
import { RestaurantNotFoundError, TableNotFoundError } from '#modules/restaurants/domain/restaurant.errors.js';

import type { UpdateTableCommand, UpdateTableResult } from './update-table.command.js';

@Injectable()
export class UpdateTableUseCase {
  constructor(
    private readonly restaurants: RestaurantRepository,
    private readonly tableUsage: TableUsagePort,
  ) {}

  public async execute(command: UpdateTableCommand): Promise<UpdateTableResult> {
    const restaurant = await this.restaurants.findById(command.restaurantId);
    if (!restaurant) throw new RestaurantNotFoundError(command.restaurantId);

    const current = restaurant.tables.find((table) => table.id === command.tableId);
    if (!current) throw new TableNotFoundError(command.tableId);

    const { tableId, code, capacity, zone } = command;
    assertTableCodeFree(restaurant.tables, code, tableId);
    if (capacity < current.capacity) {
      assertTableHolds(await this.tableUsage.findUpcomingUsage(restaurant.id, tableId), capacity);
    }

    const table = { id: tableId, code, capacity, zone };
    await this.restaurants.updateTable(restaurant.id, table);
    return table;
  }
}
