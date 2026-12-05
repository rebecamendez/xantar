import { Clock } from '../domain/clock.js';

export class SystemClock extends Clock {
  public now(): Temporal.Instant {
    return Temporal.Now.instant();
  }
}
