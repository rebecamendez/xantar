import { describe, expect, it } from 'vitest';

import { type Claims, staffRestaurantId } from './claims';

const HERE = '01900000-0000-7000-8000-000000000001';
const ELSEWHERE = '01900000-0000-7000-8000-000000000002';

function claims(memberships: Claims['memberships']): Claims {
  return { sub: 'user-test', customerId: '01900000-0000-7000-8000-000000000101', memberships };
}

describe('staffRestaurantId', () => {
  describe('given a customer', () => {
    it('should be null', () => {
      expect(staffRestaurantId(claims([{ restaurantId: HERE, role: 'customer' }]), HERE)).toBeNull();
    });
  });

  describe('given a person who is staff of two restaurants', () => {
    it('should pick the preferred one', () => {
      const both = claims([
        { restaurantId: ELSEWHERE, role: 'staff' },
        { restaurantId: HERE, role: 'manager' },
      ]);

      expect(staffRestaurantId(both, HERE)).toBe(HERE);
    });

    it('should pick the first when they do not work at the preferred one', () => {
      const both = claims([
        { restaurantId: ELSEWHERE, role: 'staff' },
        { restaurantId: HERE, role: 'customer' },
      ]);

      expect(staffRestaurantId(both, HERE)).toBe(ELSEWHERE);
    });
  });
});
