import { TableCodeTakenError, TableInUseError, TableTooSmallError } from '../restaurant.errors.js';
import type { Table } from '../restaurant.js';
import type { TableUsage } from '../table-usage.js';

/** A code names one table of the restaurant. `ownTableId` lets a table keep its own code. */
export function assertTableCodeFree(tables: readonly Table[], code: string, ownTableId?: string): void {
  if (tables.some((table) => table.code === code && table.id !== ownTableId)) throw new TableCodeTakenError(code);
}

export function assertTableUnused(usage: TableUsage): void {
  if (usage.reservations > 0) throw new TableInUseError();
}

export function assertTableHolds(usage: TableUsage, capacity: number): void {
  if (usage.largestPartySize > capacity) throw new TableTooSmallError(usage.largestPartySize);
}
