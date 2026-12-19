import { describe, expect, it } from 'vitest';

import { DINNER_SHIFT, LUNCH_SHIFT } from '#test/fixtures/casa-xantar.js';

import { InvalidShiftHoursError, ShiftOverlapsError } from '../restaurant.errors.js';
import type { Shift } from '../restaurant.js';
import { assertShiftFits } from './shift.policy.js';

const lunchOnTuesday: Shift = { id: '01900000-0000-7000-8000-000000001000', weekday: 2, ...LUNCH_SHIFT };

describe('assertShiftFits', () => {
  describe('given a lunch shift on Tuesday', () => {
    it('should accept a dinner shift the same day', () => {
      expect(() => {
        assertShiftFits([lunchOnTuesday], { weekday: 2, ...DINNER_SHIFT });
      }).not.toThrow();
    });

    it('should accept a shift that starts when the other ends', () => {
      expect(() => {
        assertShiftFits([lunchOnTuesday], { weekday: 2, opensAt: LUNCH_SHIFT.closesAt, closesAt: '18:00' });
      }).not.toThrow();
    });

    it('should accept the same hours on another day', () => {
      expect(() => {
        assertShiftFits([lunchOnTuesday], { weekday: 3, ...LUNCH_SHIFT });
      }).not.toThrow();
    });

    it('should refuse a shift that overlaps it', () => {
      expect(() => {
        assertShiftFits([lunchOnTuesday], { weekday: 2, opensAt: '15:00', closesAt: '18:00' });
      }).toThrow(ShiftOverlapsError);
    });
  });

  describe('given any shift', () => {
    it.each([
      ['closes before it opens', '23:00', '01:00'],
      ['closes when it opens', '20:00', '20:00'],
    ])('should refuse one that %s', (_name, opensAt, closesAt) => {
      expect(() => {
        assertShiftFits([], { weekday: 2, opensAt, closesAt });
      }).toThrow(InvalidShiftHoursError);
    });
  });
});
