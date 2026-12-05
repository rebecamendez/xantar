export function toInstant(date: Date): Temporal.Instant {
  return Temporal.Instant.fromEpochMilliseconds(date.getTime());
}

export function toDate(instant: Temporal.Instant): Date {
  return new Date(instant.epochMilliseconds);
}

/** The driver adapter reports the constraint in different shapes, so search the error and its causes. */
export function isConstraintViolation(error: unknown, constraintName: string): boolean {
  for (let current: unknown = error; current instanceof Error; current = current.cause) {
    if (current.message.includes(constraintName)) return true;
    if ('meta' in current && JSON.stringify(current.meta).includes(constraintName)) return true;
  }
  return false;
}
