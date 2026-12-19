import { describe, expect, it } from 'vitest';

import { InvalidRestaurantTimeZoneError } from '../restaurant.errors.js';
import { TimeZone } from './time-zone.js';

describe('TimeZone', () => {
  describe('given a valid IANA time zone', () => {
    it('should keep the time zone', () => {
      expect(TimeZone.of('Europe/Madrid').value).toBe('Europe/Madrid');
    });
  });

  describe('given an invalid time zone', () => {
    it.each(['Mars/Phobos', 'Not/AZone', '', 'UTC+1', 123, null, undefined])('should reject %j', (value) => {
      expect(() => TimeZone.of(value)).toThrow(InvalidRestaurantTimeZoneError);
    });
  });
});
