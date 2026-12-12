import { describe, expect, it } from 'vitest';

import { formatDate, formatTime } from './format';

describe('formatDate', () => {
  describe('given a calendar date', () => {
    describe('when it is formatted for each language', () => {
      it('should write it in that language, without moving the day', () => {
        expect(formatDate('2030-06-15', 'en')).toBe('June 15, 2030');
        expect(formatDate('2030-06-15', 'es')).toBe('15 de junio de 2030');
      });
    });
  });
});

describe('formatTime', () => {
  describe('given a clock time', () => {
    describe('when it is formatted for each language', () => {
      it('should keep the hour of the restaurant, on 24 hours', () => {
        expect(formatTime('21:00', 'en')).toBe('21:00');
        expect(formatTime('09:30', 'es')).toBe('09:30');
      });
    });
  });
});
