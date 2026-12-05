import { describe, expect, it } from 'vitest';

import { CustomerBlockedError } from '../reservation.errors.js';
import { assertCustomerCanBook } from './no-show.policy.js';

describe('assertCustomerCanBook', () => {
  describe('given a no-show threshold of 3', () => {
    describe('when the customer is below it', () => {
      it('should let them book', () => {
        expect(() => {
          assertCustomerCanBook(2, 3);
        }).not.toThrow();
      });
    });

    describe('when the customer reached it', () => {
      it('should block them', () => {
        expect(() => {
          assertCustomerCanBook(3, 3);
        }).toThrow(CustomerBlockedError);
      });
    });
  });
});
