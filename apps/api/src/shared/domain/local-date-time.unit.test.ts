import { describe, expect, it } from 'vitest';

import { fromLocal, toLocal } from './local-date-time.js';

const MADRID = 'Europe/Madrid';

describe('local date and time', () => {
  describe('given a local date and time in the restaurant time zone', () => {
    describe.each([
      ['summer time', '2030-06-15', '2030-06-15T17:00:00Z'],
      ['winter time', '2030-01-15', '2030-01-15T18:00:00Z'],
    ])('when it is read in %s', (_name, date, utc) => {
      it('should give the instant in UTC', () => {
        expect(fromLocal({ date, time: '19:00' }, MADRID).toInstant().toString()).toBe(utc);
      });
    });

    describe.each([
      ['a date that does not exist', { date: '2030-02-30', time: '19:00' }],
      ['a time that does not exist', { date: '2030-06-15', time: '25:00' }],
    ])('when it has %s', (_name, local) => {
      it('should throw a RangeError', () => {
        expect(() => fromLocal(local, MADRID)).toThrow(RangeError);
      });
    });
  });

  describe('given an instant', () => {
    describe('when it is read in the restaurant time zone', () => {
      it('should give the local date and time, with no seconds', () => {
        const instant = Temporal.Instant.from('2030-06-15T17:00:00Z');

        expect(toLocal(instant, MADRID)).toStrictEqual({ date: '2030-06-15', time: '19:00' });
      });
    });

    describe('when the local day is not the UTC day', () => {
      it('should give the local day', () => {
        const instant = Temporal.Instant.from('2030-06-15T23:30:00Z');

        expect(toLocal(instant, MADRID)).toStrictEqual({ date: '2030-06-16', time: '01:30' });
      });
    });
  });

  describe('given a local date and time converted to an instant and back', () => {
    it('should give the same local date and time', () => {
      const local = { date: '2030-01-15', time: '21:45' };

      expect(toLocal(fromLocal(local, MADRID).toInstant(), MADRID)).toStrictEqual(local);
    });
  });
});
