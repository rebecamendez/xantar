import { describe, expect, it } from 'vitest';

import { bookableRestaurant } from '#test/fixtures/bookable-restaurant.fixture.js';
import { SATURDAY_DINNER } from '#test/fixtures/casa-xantar.js';

import { toRestaurantTime } from './bookable-restaurant.js';
import { InvalidReservationTimeError } from './reservation.errors.js';

describe('toRestaurantTime', () => {
  const restaurant = bookableRestaurant();

  describe('given a restaurant in Madrid', () => {
    describe('when reading a winter date (UTC+1)', () => {
      it('should return the instant for the local time', () => {
        expect(toRestaurantTime(restaurant, SATURDAY_DINNER.date, SATURDAY_DINNER.time).toInstant().toString()).toBe(
          SATURDAY_DINNER.startsAt,
        );
      });
    });

    describe('when reading a summer date (UTC+2)', () => {
      it('should follow daylight saving time', () => {
        expect(toRestaurantTime(restaurant, '2027-07-10', '21:00').toInstant().toString()).toBe('2027-07-10T19:00:00Z');
      });
    });

    describe('when the date or time is malformed', () => {
      it.each([
        ['2026-13-01', '21:00'],
        ['2026-12-12', '25:00'],
        ['12/12/2026', '21:00'],
      ])('should reject %s %s', (date, time) => {
        expect(() => toRestaurantTime(restaurant, date, time)).toThrow(InvalidReservationTimeError);
      });
    });
  });
});
