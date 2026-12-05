/** The only place that converts between local dates and times and instants. See API ADR 0003. */

export const LOCAL_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
export const LOCAL_TIME_PATTERN = /^\d{2}:\d{2}$/;

export interface LocalDateTime {
  readonly date: string; // YYYY-MM-DD
  readonly time: string; // HH:mm
}

/** Throws a RangeError when the date or time does not exist. */
export function fromLocal(local: LocalDateTime, timeZone: string): Temporal.ZonedDateTime {
  return Temporal.PlainDate.from(local.date).toZonedDateTime({
    timeZone,
    plainTime: Temporal.PlainTime.from(local.time),
  });
}

export function toLocal(instant: Temporal.Instant, timeZone: string): LocalDateTime {
  const zoned = instant.toZonedDateTimeISO(timeZone);
  return {
    date: zoned.toPlainDate().toString(),
    time: zoned.toPlainTime().toString({ smallestUnit: 'minute' }),
  };
}
