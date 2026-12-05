import { describe, expect, it } from 'vitest';

import { InvalidPartySizeError } from '../reservation.errors.js';
import { PartySize } from './party-size.js';

describe('PartySize', () => {
  describe('given a whole number of people', () => {
    describe('when it is created', () => {
      it('should keep the value', () => {
        expect(PartySize.of(4).value).toBe(4);
      });
    });
  });

  describe('given something that is not a positive whole number', () => {
    describe('when it is created', () => {
      it.each([0, -2, 2.5, Number.NaN])('should reject %s', (value) => {
        expect(() => PartySize.of(value)).toThrow(InvalidPartySizeError);
      });
    });
  });
});
