import { MisalignedStartTimeError, ReservationInThePastError } from '../reservation.errors.js';

/**
 * A reservation starts in the future, on a slot boundary of the restaurant
 * (every 15 minutes by default: 13:00, 13:15...), counted in local time.
 */
export function assertBookableTime(
  start: Temporal.ZonedDateTime,
  now: Temporal.Instant,
  slotIntervalMinutes: number,
): void {
  if (Temporal.Instant.compare(start.toInstant(), now) <= 0) throw new ReservationInThePastError();

  const minuteOfDay = start.hour * 60 + start.minute;
  const isOnTheMinute = start.second === 0 && start.millisecond === 0;
  if (!isOnTheMinute || minuteOfDay % slotIntervalMinutes !== 0) {
    throw new MisalignedStartTimeError(slotIntervalMinutes);
  }
}
