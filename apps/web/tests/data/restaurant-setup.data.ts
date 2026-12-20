import {
  getAddShiftMockHandler201,
  getAddShiftMockHandler409,
  getAddTableMockHandler201,
  getAddTableMockHandler409,
  getGetRestaurantSetupMockHandler,
  getRemoveShiftMockHandler200,
  getRemoveTableMockHandler200,
  getRemoveTableMockHandler409,
} from '../../src/shared/api/generated/endpoints/restaurants/restaurants.msw';
import type { GetRestaurantSetupResponse, ProblemDetailsResponse } from '../../src/shared/api/generated/models';

// Complete answers, typed with the generated models: a field the API adds and requires fails the type check here.

export const SETUP_RESTAURANT_ID = '01900000-0000-7000-8000-000000000001';

const LUNCH = { opensAt: '13:00', closesAt: '16:00' };
const DINNER = { opensAt: '20:00', closesAt: '23:30' };

export const CASA_XANTAR_SETUP: GetRestaurantSetupResponse = {
  id: SETUP_RESTAURANT_ID,
  name: 'Casa Xantar',
  timeZone: 'Europe/Madrid',
  shifts: [
    { id: '01900000-0000-7000-8000-000000000301', weekday: 2, ...LUNCH },
    { id: '01900000-0000-7000-8000-000000000302', weekday: 2, ...DINNER },
    { id: '01900000-0000-7000-8000-000000000303', weekday: 6, ...DINNER },
  ],
  tables: [
    { id: '01900000-0000-7000-8000-000000000401', code: 'T1', capacity: 2, zone: 'dining_room' },
    { id: '01900000-0000-7000-8000-000000000402', code: 'T2', capacity: 4, zone: 'dining_room' },
    { id: '01900000-0000-7000-8000-000000000403', code: 'T4', capacity: 2, zone: 'terrace' },
    { id: '01900000-0000-7000-8000-000000000404', code: 'B1', capacity: 1, zone: 'bar' },
  ],
};

export const RESTAURANT_WITHOUT_SHIFTS = getGetRestaurantSetupMockHandler({ ...CASA_XANTAR_SETUP, shifts: [] });
export const RESTAURANT_SETUP = getGetRestaurantSetupMockHandler(CASA_XANTAR_SETUP);

const problem = (status: number, title: string, code: string): ProblemDetailsResponse => ({
  status,
  title,
  type: `urn:xantar:problem:${code}`,
  code,
});

export const SHIFT_ADDED = getAddShiftMockHandler201({
  id: '01900000-0000-7000-8000-000000000304',
  weekday: 1,
  opensAt: '13:00',
  closesAt: '16:00',
});
export const SHIFT_OVERLAPS = getAddShiftMockHandler409(problem(409, 'Conflict', 'shift.overlaps'));
export const SHIFT_REMOVED = getRemoveShiftMockHandler200({ id: '01900000-0000-7000-8000-000000000301' });

export const TABLE_ADDED = getAddTableMockHandler201({
  id: '01900000-0000-7000-8000-000000000405',
  code: 'T9',
  capacity: 6,
  zone: 'dining_room',
});
export const TABLE_CODE_TAKEN = getAddTableMockHandler409(problem(409, 'Conflict', 'table.code_taken'));
export const TABLE_REMOVED = getRemoveTableMockHandler200({ id: '01900000-0000-7000-8000-000000000403' });
export const TABLE_HAS_RESERVATIONS = getRemoveTableMockHandler409(
  problem(409, 'Conflict', 'table.has_upcoming_reservations'),
);
