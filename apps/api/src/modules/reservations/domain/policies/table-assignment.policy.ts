import type { BookableTable, TableZone } from '../bookable-restaurant.js';
import { NoTableAvailableError, PartyTooLargeError } from '../reservation.errors.js';
import type { PartySize } from '../value-objects/party-size.js';

export interface TableAssignmentInput {
  readonly tables: readonly BookableTable[];
  readonly partySize: PartySize;
  readonly zone?: TableZone | undefined;
  /** Tables already held by an overlapping active reservation. */
  readonly busyTableIds: ReadonlySet<string>;
}

/** The smallest free table that fits; ties go to the lowest code (T2 before T10). Tables are never combined. */
export function chooseTable({ tables, partySize, zone, busyTableIds }: TableAssignmentInput): BookableTable {
  const inZone = tables.filter((table) => zone === undefined || table.zone === zone);
  const fitting = inZone.filter((table) => table.capacity >= partySize.value);
  if (fitting.length === 0) {
    throw new PartyTooLargeError(partySize.value, Math.max(0, ...inZone.map((table) => table.capacity)));
  }

  const [smallestFree] = fitting
    .filter((table) => !busyTableIds.has(table.id))
    .sort((a, b) => a.capacity - b.capacity || a.code.localeCompare(b.code, 'en', { numeric: true }));
  if (!smallestFree) throw new NoTableAvailableError();

  return smallestFree;
}
