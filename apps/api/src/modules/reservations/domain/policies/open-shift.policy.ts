import type { ShiftWindow } from '../bookable-restaurant.js';
import { OutsideOpenShiftError } from '../reservation.errors.js';

/** Only the start counts: 15:30 is valid in a 13:00-16:00 shift even though it ends later. */
export function assertWithinOpenShift(start: Temporal.ZonedDateTime, shifts: readonly ShiftWindow[]): void {
  const localTime = start.toPlainTime();

  const isOpen = shifts.some(
    (shift) =>
      shift.weekday === start.dayOfWeek &&
      Temporal.PlainTime.compare(shift.opensAt, localTime) <= 0 &&
      Temporal.PlainTime.compare(localTime, shift.closesAt) < 0,
  );

  if (!isOpen) throw new OutsideOpenShiftError();
}
