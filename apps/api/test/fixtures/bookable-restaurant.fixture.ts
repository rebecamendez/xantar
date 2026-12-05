import { CASA_XANTAR, CASA_XANTAR_SHIFT_TIMES, exampleTable } from '#test/fixtures/casa-xantar.js';

import type { BookableRestaurant, ShiftWindow } from '../../src/modules/reservations/domain/bookable-restaurant.js';

export const madridShifts: ShiftWindow[] = CASA_XANTAR_SHIFT_TIMES.map((shift) => ({
  weekday: shift.weekday,
  opensAt: Temporal.PlainTime.from(shift.opensAt),
  closesAt: Temporal.PlainTime.from(shift.closesAt),
}));

export function bookableRestaurant(overrides: Partial<BookableRestaurant> = {}): BookableRestaurant {
  return {
    id: CASA_XANTAR.id,
    timeZone: CASA_XANTAR.timeZone,
    reservationDurationMinutes: CASA_XANTAR.reservationDurationMinutes,
    slotIntervalMinutes: CASA_XANTAR.slotIntervalMinutes,
    noShowThreshold: CASA_XANTAR.noShowThreshold,
    shifts: madridShifts,
    tables: [exampleTable('T1'), exampleTable('T3'), exampleTable('P1')],
    ...overrides,
  };
}

/** A local date and time at Casa Xantar. */
export function madrid(dateTime: string): Temporal.ZonedDateTime {
  return Temporal.PlainDateTime.from(dateTime).toZonedDateTime(CASA_XANTAR.timeZone);
}
