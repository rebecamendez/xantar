/** The only source of the current time, so tests can freeze it. */
export abstract class Clock {
  public abstract now(): Temporal.Instant;
}
