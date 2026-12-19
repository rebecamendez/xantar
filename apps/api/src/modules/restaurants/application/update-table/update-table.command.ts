import type { TableZone } from '#modules/restaurants/domain/restaurant.js';

export { TABLE_ZONES } from '#modules/restaurants/domain/restaurant.js';

export interface UpdateTableCommand {
  readonly restaurantId: string;
  readonly tableId: string;
  readonly code: string;
  readonly capacity: number;
  readonly zone: TableZone;
}

export interface UpdateTableResult {
  readonly id: string;
  readonly code: string;
  readonly capacity: number;
  readonly zone: TableZone;
}
