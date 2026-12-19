import type { TableZone } from '#modules/restaurants/domain/restaurant.js';

export type { TableZone };

export interface GetRestaurantQuery {
  readonly restaurantId: string;
}

export interface GetRestaurantResult {
  readonly id: string;
  readonly name: string;
  readonly timeZone: string;
  readonly reservationDurationMinutes: number;
  readonly slotIntervalMinutes: number;
  readonly noShowThreshold: number;
  readonly shifts: readonly { readonly weekday: number; readonly opensAt: string; readonly closesAt: string }[];
  readonly tables: readonly {
    readonly id: string;
    readonly code: string;
    readonly capacity: number;
    readonly zone: TableZone;
  }[];
}
