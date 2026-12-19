import { describe, expect, it } from 'vitest';

import { ANA, VOICE_AGENT } from '#test/fixtures/casa-xantar.js';

import type { Principal } from '../authentication/principal.js';
import { MyReservationsPolicy } from './my-reservations.policy.js';

describe('MyReservationsPolicy', () => {
  const policy = new MyReservationsPolicy();

  describe('list', () => {
    describe('given a user with a customer record', () => {
      it('should allow them', () => {
        const user: Principal = { kind: 'user', userId: ANA.userId, customerId: ANA.id, memberships: [] };

        expect(policy.list(user)).toBe(true);
      });
    });

    describe('given a user without a customer record', () => {
      it('should deny them', () => {
        const user: Principal = { kind: 'user', userId: ANA.userId, customerId: null, memberships: [] };

        expect(policy.list(user)).toBe(false);
      });
    });

    describe('given a service account or nobody', () => {
      it('should deny them', () => {
        const account: Principal = {
          kind: 'service_account',
          serviceAccountId: VOICE_AGENT.id,
          name: VOICE_AGENT.name,
        };

        expect([policy.list(account), policy.list(null)]).toStrictEqual([false, false]);
      });
    });
  });
});
