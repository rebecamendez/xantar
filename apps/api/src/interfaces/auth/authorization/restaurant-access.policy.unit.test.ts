import { describe, expect, it } from 'vitest';

import { OTHER_RESTAURANT_ID } from '#test/builders/prisma/ids.js';
import { ANA, CASA_XANTAR, VOICE_AGENT } from '#test/fixtures/casa-xantar.js';

import type { Principal, RestaurantRole } from '../authentication/principal.js';
import { RestaurantAccessPolicy } from './restaurant-access.policy.js';

function userWithRole(restaurantId: string, role: RestaurantRole): Principal {
  return {
    kind: 'user',
    userId: ANA.userId,
    customerId: ANA.id,
    memberships: [{ restaurantId, role }],
  };
}

describe('RestaurantAccessPolicy', () => {
  const policy = new RestaurantAccessPolicy();

  describe('book', () => {
    describe('given a user with a role in the restaurant', () => {
      it.each(['customer', 'staff', 'manager'] as const)('should allow the %s role', (role) => {
        expect(policy.book(userWithRole(CASA_XANTAR.id, role), CASA_XANTAR.id)).toBe(true);
      });
    });

    describe('given a user whose only role is in another restaurant', () => {
      it('should refuse them', () => {
        expect(policy.book(userWithRole(OTHER_RESTAURANT_ID, 'manager'), CASA_XANTAR.id)).toBe(false);
      });
    });

    describe('given a service account', () => {
      const voiceAgent: Principal = {
        kind: 'service_account',
        serviceAccountId: VOICE_AGENT.id,
        name: VOICE_AGENT.name,
        restaurantIds: [CASA_XANTAR.id],
      };

      it('should allow it in a restaurant of its key', () => {
        expect(policy.book(voiceAgent, CASA_XANTAR.id)).toBe(true);
      });

      it('should refuse it in a restaurant that is not in its key', () => {
        expect(policy.book(voiceAgent, OTHER_RESTAURANT_ID)).toBe(false);
      });
    });

    describe('given no caller', () => {
      it('should refuse', () => {
        expect(policy.book(null, CASA_XANTAR.id)).toBe(false);
      });
    });
  });
});
