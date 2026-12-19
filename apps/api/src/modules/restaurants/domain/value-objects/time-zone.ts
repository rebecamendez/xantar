import { InvalidRestaurantTimeZoneError } from '../restaurant.errors.js';

const IANA_TIME_ZONES: ReadonlySet<string> = new Set(Intl.supportedValuesOf('timeZone'));

export class TimeZone {
  private constructor(public readonly value: string) {}

  public static of(value: unknown): TimeZone {
    if (typeof value !== 'string' || !IANA_TIME_ZONES.has(value)) {
      throw new InvalidRestaurantTimeZoneError(value);
    }
    return new TimeZone(value);
  }
}
