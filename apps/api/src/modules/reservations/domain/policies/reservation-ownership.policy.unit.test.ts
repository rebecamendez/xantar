import { describe, expect, it } from 'vitest';

import { ANA, VOICE_AGENT, XOAN } from '#test/fixtures/casa-xantar.js';

import { NotYourReservationError } from '../reservation.errors.js';
import { assertMayActFor } from './reservation-ownership.policy.js';

describe('assertMayActFor', () => {
  describe('given a customer', () => {
    const ana = { kind: 'customer', customerId: ANA.id } as const;

    describe('when they act for themselves', () => {
      it('should allow it', () => {
        expect(() => {
          assertMayActFor(ana, ANA.id);
        }).not.toThrow();
      });
    });

    describe('when they act for someone else', () => {
      it('should stop them', () => {
        expect(() => {
          assertMayActFor(ana, XOAN.id);
        }).toThrow(NotYourReservationError);
      });
    });
  });

  describe('given staff or a service account', () => {
    describe('when they act for any customer', () => {
      it.each([{ kind: 'staff' } as const, { kind: 'service_account', serviceAccountId: VOICE_AGENT.id } as const])(
        'should allow $kind',
        (actor) => {
          expect(() => {
            assertMayActFor(actor, XOAN.id);
          }).not.toThrow();
        },
      );
    });
  });
});
