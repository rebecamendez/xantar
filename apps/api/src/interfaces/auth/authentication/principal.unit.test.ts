import { describe, expect, it } from 'vitest';

import { OTHER_RESTAURANT_ID } from '#test/builders/prisma/ids.js';
import { ANA, CASA_XANTAR, VOICE_AGENT } from '#test/fixtures/casa-xantar.js';

import { type Principal, type RestaurantRole, roleIn, toActor } from './principal.js';

function userWithRole(role: RestaurantRole | null, customerId: string | null = ANA.id): Principal {
  return {
    kind: 'user',
    userId: ANA.userId,
    customerId,
    memberships: role ? [{ restaurantId: CASA_XANTAR.id, role }] : [],
  };
}

describe('toActor', () => {
  describe('given a customer of the restaurant', () => {
    it('should act as that customer', () => {
      expect(toActor(userWithRole('customer'), CASA_XANTAR.id)).toStrictEqual({
        kind: 'customer',
        customerId: ANA.id,
      });
    });
  });

  describe('given staff or a manager of the restaurant', () => {
    it.each(['staff', 'manager'] as const)('should treat the %s role as staff', (role) => {
      expect(toActor(userWithRole(role), CASA_XANTAR.id)).toStrictEqual({ kind: 'staff' });
    });
  });

  describe('given a user with no customer record', () => {
    it('should act as nobody, so the domain rejects them', () => {
      expect(toActor(userWithRole('customer', null), CASA_XANTAR.id)).toStrictEqual({
        kind: 'customer',
        customerId: '',
      });
    });
  });

  describe('given a service account', () => {
    it('should act as that service account', () => {
      const voiceAgent: Principal = {
        kind: 'service_account',
        serviceAccountId: VOICE_AGENT.id,
        name: VOICE_AGENT.name,
      };

      expect(toActor(voiceAgent, CASA_XANTAR.id)).toStrictEqual({
        kind: 'service_account',
        serviceAccountId: VOICE_AGENT.id,
      });
    });
  });

  describe('roleIn', () => {
    it('should give a user the role of their membership in that restaurant', () => {
      expect(roleIn(userWithRole('manager'), CASA_XANTAR.id)).toBe('manager');
    });

    it('should make a user a customer in a restaurant where they have no membership', () => {
      expect(roleIn(userWithRole('manager'), OTHER_RESTAURANT_ID)).toBe('customer');
    });

    it('should make a service account an agent in any restaurant', () => {
      const voiceAgent: Principal = {
        kind: 'service_account',
        serviceAccountId: VOICE_AGENT.id,
        name: VOICE_AGENT.name,
      };

      expect(roleIn(voiceAgent, OTHER_RESTAURANT_ID)).toBe('agent');
    });
  });
});
