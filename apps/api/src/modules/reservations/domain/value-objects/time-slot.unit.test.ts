import { describe, expect, it } from 'vitest';

import { SATURDAY_DINNER } from '#test/fixtures/casa-xantar.js';

import { TimeSlot } from './time-slot.js';

const at = (iso: string): Temporal.Instant => Temporal.Instant.from(iso);
const dinnerStart = SATURDAY_DINNER.startsAt;
const dinnerEnd = SATURDAY_DINNER.endsAt;
const overlapStart = Temporal.Instant.from(dinnerEnd).subtract({ minutes: 15 }).toString();

describe('TimeSlot', () => {
  describe('given a start and a duration', () => {
    describe('when the slot is created', () => {
      it('should end after the given duration', () => {
        const slot = TimeSlot.starting(at(dinnerStart), 90);

        expect(slot.end.toString()).toBe(dinnerEnd);
      });
    });
  });

  describe('given a dinner slot from 20:00 to 21:30', () => {
    const dinner = TimeSlot.starting(at(dinnerStart), 90);

    describe('when another slot starts before it ends', () => {
      it('should overlap in both directions', () => {
        const later = TimeSlot.starting(at(overlapStart), 90);

        expect(dinner.overlaps(later)).toBe(true);
        expect(later.overlaps(dinner)).toBe(true);
      });
    });

    describe('when another slot starts exactly when it ends', () => {
      it('should not overlap (half-open slots)', () => {
        const backToBack = TimeSlot.starting(at(dinnerEnd), 90);

        expect(dinner.overlaps(backToBack)).toBe(false);
      });
    });
  });

  describe('given an end before the start', () => {
    describe('when the slot is restored', () => {
      it('should refuse it', () => {
        expect(() => TimeSlot.restore(at(dinnerEnd), at(dinnerStart))).toThrow(RangeError);
      });
    });
  });
});
