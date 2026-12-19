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
      it('should allow them as a customer', () => {
        expect(policy.book(userWithRole(OTHER_RESTAURANT_ID, 'manager'), CASA_XANTAR.id)).toBe(true);
      });
    });

    describe('given a service account', () => {
      it('should allow it in any restaurant', () => {
        const voiceAgent: Principal = {
          kind: 'service_account',
          serviceAccountId: VOICE_AGENT.id,
          name: VOICE_AGENT.name,
        };

        expect(policy.book(voiceAgent, CASA_XANTAR.id)).toBe(true);
      });
    });

    describe('given no caller', () => {
      it('should refuse', () => {
        expect(policy.book(null, CASA_XANTAR.id)).toBe(false);
      });
    });
  });
  describe('markNoShow', () => {
    describe('given a user with a role in the restaurant', () => {
      it.each([
        ['staff', true],
        ['manager', true],
        ['customer', false],
      ] as const)('should answer for the %s role: %s', (role, allowed) => {
        expect(policy.markNoShow(userWithRole(CASA_XANTAR.id, role), CASA_XANTAR.id)).toBe(allowed);
      });
    });

    describe('given a staff member of another restaurant', () => {
      it('should deny them: they are a customer here', () => {
        expect(policy.markNoShow(userWithRole(OTHER_RESTAURANT_ID, 'staff'), CASA_XANTAR.id)).toBe(false);
      });
    });

    describe('given a service account or no caller', () => {
      it('should deny them', () => {
        const voiceAgent: Principal = {
          kind: 'service_account',
          serviceAccountId: VOICE_AGENT.id,
          name: VOICE_AGENT.name,
        };

        expect([policy.markNoShow(voiceAgent, CASA_XANTAR.id), policy.markNoShow(null, CASA_XANTAR.id)]).toStrictEqual([
          false,
          false,
        ]);
      });
    });
  });

  describe('manageRestaurant', () => {
    describe('given a user with a role in the restaurant', () => {
      it.each([
        ['manager', true],
        ['staff', false],
        ['customer', false],
      ] as const)('should answer for the %s role: %s', (role, allowed) => {
        expect(policy.manageRestaurant(userWithRole(CASA_XANTAR.id, role), CASA_XANTAR.id)).toBe(allowed);
      });
    });

    describe('given a manager of another restaurant', () => {
      it('should deny them: they are a customer here', () => {
        expect(policy.manageRestaurant(userWithRole(OTHER_RESTAURANT_ID, 'manager'), CASA_XANTAR.id)).toBe(false);
      });
    });

    describe('given a service account or no caller', () => {
      it('should deny them', () => {
        const voiceAgent: Principal = {
          kind: 'service_account',
          serviceAccountId: VOICE_AGENT.id,
          name: VOICE_AGENT.name,
        };

        expect([
          policy.manageRestaurant(voiceAgent, CASA_XANTAR.id),
          policy.manageRestaurant(null, CASA_XANTAR.id),
        ]).toStrictEqual([false, false]);
      });
    });
  });

  describe('listReservations', () => {
    describe('given a user with a role in the restaurant', () => {
      it.each([
        ['staff', true],
        ['manager', true],
        ['customer', false],
      ] as const)('should answer for the %s role: %s', (role, allowed) => {
        expect(policy.listReservations(userWithRole(CASA_XANTAR.id, role), CASA_XANTAR.id)).toBe(allowed);
      });
    });

    describe('given a staff member of another restaurant, a service account or no caller', () => {
      it('should deny them', () => {
        const voiceAgent: Principal = {
          kind: 'service_account',
          serviceAccountId: VOICE_AGENT.id,
          name: VOICE_AGENT.name,
        };

        expect([
          policy.listReservations(userWithRole(OTHER_RESTAURANT_ID, 'staff'), CASA_XANTAR.id),
          policy.listReservations(voiceAgent, CASA_XANTAR.id),
          policy.listReservations(null, CASA_XANTAR.id),
        ]).toStrictEqual([false, false, false]);
      });
    });
  });
});
