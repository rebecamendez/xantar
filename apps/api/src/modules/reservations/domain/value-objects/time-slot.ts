/** Half-open [start, end) in UTC: a slot ending at 14:30 does not overlap one starting at 14:30. */
export class TimeSlot {
  private constructor(
    public readonly start: Temporal.Instant,
    public readonly end: Temporal.Instant,
  ) {}

  public static starting(start: Temporal.Instant, durationMinutes: number): TimeSlot {
    return new TimeSlot(start, start.add({ minutes: durationMinutes }));
  }

  public static restore(start: Temporal.Instant, end: Temporal.Instant): TimeSlot {
    if (Temporal.Instant.compare(end, start) <= 0) throw new RangeError('A time slot must end after it starts.');
    return new TimeSlot(start, end);
  }

  public overlaps(other: TimeSlot): boolean {
    return Temporal.Instant.compare(this.start, other.end) < 0 && Temporal.Instant.compare(other.start, this.end) < 0;
  }
}
