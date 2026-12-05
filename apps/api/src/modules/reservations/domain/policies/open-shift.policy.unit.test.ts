import { describe, expect, it } from 'vitest';

import { madrid, madridShifts } from '#test/fixtures/bookable-restaurant.fixture.js';
import { SATURDAY_DINNER } from '#test/fixtures/casa-xantar.js';

import { OutsideOpenShiftError } from '../reservation.errors.js';
import { assertWithinOpenShift } from './open-shift.policy.js';

const saturday = SATURDAY_DINNER.date;

describe('assertWithinOpenShift', () => {
  describe('given the Saturday shifts', () => {
    describe('when the start is inside a shift', () => {
      it.each(['13:00', '15:30', '20:30', '23:15'])('should accept %s', (time) => {
        expect(() => {
          assertWithinOpenShift(madrid(`${saturday}T${time}`), madridShifts);
        }).not.toThrow();
      });
    });

    describe('when the start is outside every shift', () => {
      it.each(['12:45', '16:00', '18:00', '23:30'])('should reject %s', (time) => {
        expect(() => {
          assertWithinOpenShift(madrid(`${saturday}T${time}`), madridShifts);
        }).toThrow(OutsideOpenShiftError);
      });
    });
  });

  describe('given a day with no shifts', () => {
    describe('when the start is on that day', () => {
      it('should reject it', () => {
        expect(() => {
          assertWithinOpenShift(madrid('2026-12-14T21:00'), madridShifts);
        }).toThrow(OutsideOpenShiftError);
      });
    });
  });
});
