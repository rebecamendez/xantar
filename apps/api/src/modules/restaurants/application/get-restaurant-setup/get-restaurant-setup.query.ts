import type { TableZone } from '#modules/restaurants/domain/restaurant.js';

export { TABLE_ZONES } from '#modules/restaurants/domain/restaurant.js';

export interface GetRestaurantSetupQuery {
  readonly restaurantId: string;
}

export interface GetRestaurantSetupResult {
  readonly id: string;
  readonly name: string;
  readonly timeZone: string;
  readonly shifts: readonly {
    readonly id: string;
    readonly weekday: number;
    readonly opensAt: string;
    readonly closesAt: string;
  }[];
  readonly tables: readonly {
    readonly id: string;
    readonly code: string;
    readonly capacity: number;
    readonly zone: TableZone;
  }[];
}
