import type { TableZone } from '#modules/restaurants/domain/restaurant.js';

export { TABLE_ZONES } from '#modules/restaurants/domain/restaurant.js';

export interface AddTableCommand {
  readonly restaurantId: string;
  readonly code: string;
  readonly capacity: number;
  readonly zone: TableZone;
}

export interface AddTableResult {
  readonly id: string;
  readonly code: string;
  readonly capacity: number;
  readonly zone: TableZone;
}
