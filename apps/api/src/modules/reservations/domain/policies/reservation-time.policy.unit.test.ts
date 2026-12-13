import { describe, expect, it } from 'vitest';

import { madrid } from '#test/fixtures/bookable-restaurant.fixture.js';
import { SATURDAY_DINNER } from '#test/fixtures/casa-xantar.js';

import { MisalignedStartTimeError, ReservationInThePastError } from '../reservation.errors.js';
import { assertBookableTime } from './reservation-time.policy.js';

const { date } = SATURDAY_DINNER;
const now = madrid(`${date}T12:00`).toInstant();

describe('assertBookableTime', () => {
  describe('given 15-minute slots and now is 12:00', () => {
    describe('when the start is in the future, on a slot boundary', () => {
      it('should accept it', () => {
        expect(() => {
          assertBookableTime(madrid(`${date}T21:15`), now, 15);
        }).not.toThrow();
      });
    });

    describe('when the start is in the past', () => {
      it('should reject it', () => {
        expect(() => {
          assertBookableTime(madrid(`${date}T11:00`), now, 15);
        }).toThrow(ReservationInThePastError);
      });
    });

    describe('when the start is right now', () => {
      it('should reject it', () => {
        expect(() => {
          assertBookableTime(madrid(`${date}T12:00`), now, 15);
        }).toThrow(ReservationInThePastError);
      });
    });

    describe('when the start is between slots', () => {
      it('should reject it', () => {
        expect(() => {
          assertBookableTime(madrid(`${date}T21:10`), now, 15);
        }).toThrow(MisalignedStartTimeError);
      });
    });
  });

  describe('given 30-minute slots', () => {
    describe('when the start is on a 30-minute boundary', () => {
      it('should accept it', () => {
        expect(() => {
          assertBookableTime(madrid(`${date}T21:30`), now, 30);
        }).not.toThrow();
      });
    });

    describe('when the start is on a 15-minute boundary only', () => {
      it('should reject it', () => {
        expect(() => {
          assertBookableTime(madrid(`${date}T21:15`), now, 30);
        }).toThrow(MisalignedStartTimeError);
      });
    });
  });
});
