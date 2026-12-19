import { fromLocal } from '#shared/domain/local-date-time.js';

import { InvalidReservationTimeError } from './reservation.errors.js';

// The reservations module's view of a restaurant. The restaurants module owns the data.

export const TABLE_ZONES = ['dining_room', 'terrace', 'bar'] as const;
export type TableZone = (typeof TABLE_ZONES)[number];

export interface BookableTable {
  readonly id: string;
  readonly code: string;
  readonly capacity: number;
  readonly zone: TableZone;
}

/** A weekly opening window in the restaurant's local time. Never crosses midnight. */
export interface ShiftWindow {
  /** ISO 8601 weekday: 1 = Monday ... 7 = Sunday. */
  readonly weekday: number;
  readonly opensAt: Temporal.PlainTime;
  readonly closesAt: Temporal.PlainTime;
}

export interface BookableRestaurant {
  readonly id: string;
  readonly name: string;
  /** IANA time zone, e.g. Europe/Madrid. */
  readonly timeZone: string;
  readonly reservationDurationMinutes: number;
  readonly slotIntervalMinutes: number;
  readonly noShowThreshold: number;
  readonly shifts: readonly ShiftWindow[];
  readonly tables: readonly BookableTable[];
}

/** Reads the date and time as the customer means them: in the restaurant's time zone. */
export function toRestaurantTime(restaurant: BookableRestaurant, date: string, time: string): Temporal.ZonedDateTime {
  try {
    return fromLocal({ date, time }, restaurant.timeZone);
  } catch {
    throw new InvalidReservationTimeError(date, time);
  }
}
