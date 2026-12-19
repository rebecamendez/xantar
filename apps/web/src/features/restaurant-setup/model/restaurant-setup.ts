export type TableZone = 'dining_room' | 'terrace' | 'bar';

/** ISO 8601 weekday: 1 is Monday, 7 is Sunday. */
export const WEEKDAYS = [1, 2, 3, 4, 5, 6, 7] as const;
export type Weekday = (typeof WEEKDAYS)[number];

export const ZONES: readonly TableZone[] = ['dining_room', 'terrace', 'bar'];

export interface Shift {
  readonly id: string;
  readonly weekday: number;
  readonly opensAt: string;
  readonly closesAt: string;
}

export interface RestaurantTable {
  readonly id: string;
  readonly code: string;
  readonly capacity: number;
  readonly zone: TableZone;
}

export interface RestaurantSetup {
  readonly name: string;
  readonly timeZone: string;
  readonly shifts: readonly Shift[];
  readonly tables: readonly RestaurantTable[];
}

export interface TableRequest {
  readonly code: string;
  readonly capacity: number;
  readonly zone: TableZone;
}

export interface ShiftRequest {
  readonly weekday: number;
  readonly opensAt: string;
  readonly closesAt: string;
}

export function shiftsOf(shifts: readonly Shift[], weekday: number): readonly Shift[] {
  return shifts.filter((shift) => shift.weekday === weekday).toSorted((a, b) => a.opensAt.localeCompare(b.opensAt));
}

export function tablesOf(tables: readonly RestaurantTable[], zone: TableZone): readonly RestaurantTable[] {
  return tables
    .filter((table) => table.zone === zone)
    .toSorted((a, b) => a.code.localeCompare(b.code, 'en', { numeric: true }));
}

/** The largest party any table seats: a bigger one cannot book. */
export function largestTable(tables: readonly RestaurantTable[]): number {
  return Math.max(0, ...tables.map((table) => table.capacity));
}
