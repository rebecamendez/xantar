import type { TimeZone } from './value-objects/time-zone.js';

export type TableZone = 'dining_room' | 'terrace' | 'bar';

export interface Shift {
  readonly id: string;
  /** ISO 8601 weekday: 1 = Monday ... 7 = Sunday. */
  readonly weekday: number;
  /** Local time, HH:mm. */
  readonly opensAt: string;
  /** Local time, HH:mm. Always after opensAt. */
  readonly closesAt: string;
}

export interface Table {
  readonly id: string;
  readonly code: string;
  readonly capacity: number;
  readonly zone: TableZone;
}

export interface Restaurant {
  readonly id: string;
  readonly name: string;
  /** IANA time zone, e.g. Europe/Madrid. */
  readonly timeZone: TimeZone;
  readonly reservationDurationMinutes: number;
  readonly slotIntervalMinutes: number;
  readonly noShowThreshold: number;
  readonly shifts: readonly Shift[];
  readonly tables: readonly Table[];
}
