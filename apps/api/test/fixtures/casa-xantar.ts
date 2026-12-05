// Casa Xantar as raw rows (plain strings and numbers), tied to no database and not domain objects.
// The seed and builders insert them as they are; bookable-restaurant.fixture.ts maps them to the domain.

// ---------------------------------------------------------------------------
// Restaurant. Ids are fixed, so re-running the seed is a no-op.
// ---------------------------------------------------------------------------

export const CASA_XANTAR = {
  id: '01900000-0000-7000-8000-000000000001',
  name: 'Casa Xantar',
  timeZone: 'Europe/Madrid',
  reservationDurationMinutes: 90,
  slotIntervalMinutes: 15,
  noShowThreshold: 3,
} as const;

// ---------------------------------------------------------------------------
// Customers and service accounts
// ---------------------------------------------------------------------------

export const ANA = {
  id: '01900000-0000-7000-8000-000000000101',
  userId: 'user-ana',
  name: 'Ana García',
  email: 'ana@example.com',
  phone: '+34600000101',
} as const;

export const XOAN = {
  id: '01900000-0000-7000-8000-000000000102',
  userId: 'user-xoan',
  name: 'Xoán Pérez',
  email: 'xoan@example.com',
  phone: '+34600000102',
} as const;

export const VOICE_AGENT = {
  id: '01900000-0000-7000-8000-000000000060',
  name: 'voice-agent',
} as const;

// ---------------------------------------------------------------------------
// Shifts: lunch and dinner, Tuesday (2) to Sunday (7)
// ---------------------------------------------------------------------------

export const FIRST_SHIFT_WEEKDAY = 2;
export const LUNCH_SHIFT = { opensAt: '13:00', closesAt: '16:00' } as const;
export const DINNER_SHIFT = { opensAt: '20:30', closesAt: '23:30' } as const;

export const CASA_XANTAR_SHIFT_TIMES = [
  { id: '01900000-0000-7000-8000-000000001000', weekday: 2, ...LUNCH_SHIFT },
  { id: '01900000-0000-7000-8000-000000001001', weekday: 2, ...DINNER_SHIFT },
  { id: '01900000-0000-7000-8000-000000001002', weekday: 3, ...LUNCH_SHIFT },
  { id: '01900000-0000-7000-8000-000000001003', weekday: 3, ...DINNER_SHIFT },
  { id: '01900000-0000-7000-8000-000000001004', weekday: 4, ...LUNCH_SHIFT },
  { id: '01900000-0000-7000-8000-000000001005', weekday: 4, ...DINNER_SHIFT },
  { id: '01900000-0000-7000-8000-000000001006', weekday: 5, ...LUNCH_SHIFT },
  { id: '01900000-0000-7000-8000-000000001007', weekday: 5, ...DINNER_SHIFT },
  { id: '01900000-0000-7000-8000-000000001008', weekday: 6, ...LUNCH_SHIFT },
  { id: '01900000-0000-7000-8000-000000001009', weekday: 6, ...DINNER_SHIFT },
  { id: '01900000-0000-7000-8000-000000001010', weekday: 7, ...LUNCH_SHIFT },
  { id: '01900000-0000-7000-8000-000000001011', weekday: 7, ...DINNER_SHIFT },
] as const;

export const SATURDAY_DINNER_SHIFT = {
  id: '01900000-0000-7000-8000-000000001009',
  weekday: 6,
  ...DINNER_SHIFT,
} as const;

// ---------------------------------------------------------------------------
// Tables: T dining room, P terrace, B bar
// ---------------------------------------------------------------------------

export const CASA_XANTAR_TABLES = [
  { id: '01900000-0000-7000-8000-000000002000', code: 'T1', capacity: 2, zone: 'dining_room' },
  { id: '01900000-0000-7000-8000-000000002001', code: 'T2', capacity: 2, zone: 'dining_room' },
  { id: '01900000-0000-7000-8000-000000002002', code: 'T3', capacity: 4, zone: 'dining_room' },
  { id: '01900000-0000-7000-8000-000000002003', code: 'T4', capacity: 4, zone: 'dining_room' },
  { id: '01900000-0000-7000-8000-000000002004', code: 'T5', capacity: 6, zone: 'dining_room' },
  { id: '01900000-0000-7000-8000-000000002005', code: 'T6', capacity: 8, zone: 'dining_room' },
  { id: '01900000-0000-7000-8000-000000002006', code: 'P1', capacity: 2, zone: 'terrace' },
  { id: '01900000-0000-7000-8000-000000002007', code: 'P2', capacity: 4, zone: 'terrace' },
  { id: '01900000-0000-7000-8000-000000002008', code: 'P3', capacity: 4, zone: 'terrace' },
  { id: '01900000-0000-7000-8000-000000002009', code: 'B1', capacity: 1, zone: 'bar' },
  { id: '01900000-0000-7000-8000-000000002010', code: 'B2', capacity: 2, zone: 'bar' },
  { id: '01900000-0000-7000-8000-000000002011', code: 'B3', capacity: 2, zone: 'bar' },
] as const;

// ---------------------------------------------------------------------------
// Test only: not seeded
// ---------------------------------------------------------------------------

// The tie-break unit test needs two tables with the same capacity.
const EXTRA_TABLE = {
  id: '01900000-0000-7000-8000-000000002012',
  code: 'T10',
  capacity: 2,
  zone: 'dining_room',
} as const;

/** Matches the clock the tests freeze on 2026-12-01; 2026-12-12 is a Saturday. */
export const SATURDAY_DINNER = {
  date: '2026-12-12',
  time: '21:00',
  startsAt: '2026-12-12T20:00:00Z',
  endsAt: '2026-12-12T21:30:00Z',
} as const;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

export type ExampleTable = (typeof CASA_XANTAR_TABLES)[number] | typeof EXTRA_TABLE;

export function exampleTable(code: string): ExampleTable {
  const found = [...CASA_XANTAR_TABLES, EXTRA_TABLE].find((table) => table.code === code);
  if (!found) throw new Error(`Unknown example table: ${code}`);
  return found;
}
