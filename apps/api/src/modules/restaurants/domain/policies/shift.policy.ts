import { InvalidShiftHoursError, ShiftOverlapsError } from '../restaurant.errors.js';
import type { Shift } from '../restaurant.js';

export type NewShift = Omit<Shift, 'id'>;

/** A shift closes after it opens, and touching another shift of the same day is fine, overlapping is not. */
export function assertShiftFits(existing: readonly Shift[], candidate: NewShift): void {
  if (candidate.closesAt <= candidate.opensAt) throw new InvalidShiftHoursError();

  const overlaps = existing.some(
    (shift) =>
      shift.weekday === candidate.weekday && shift.opensAt < candidate.closesAt && candidate.opensAt < shift.closesAt,
  );
  if (overlaps) throw new ShiftOverlapsError();
}
