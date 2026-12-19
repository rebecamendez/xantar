import { describe, expect, it } from 'vitest';

import { testUuid } from '#test/builders/prisma/ids.js';
import { ANA, CASA_XANTAR, exampleTable, SATURDAY_DINNER, VOICE_AGENT, XOAN } from '#test/fixtures/casa-xantar.js';

import {
  ReservationNotCancellableError,
  ReservationNotFoundError,
  TooLateToCancelError,
} from '../reservation.errors.js';
import { Reservation, type ReservationStatus } from '../reservation.js';
import { PartySize } from '../value-objects/party-size.js';
import { TimeSlot } from '../value-objects/time-slot.js';
import { assertMayCancel } from './cancellation.policy.js';

// The reservation starts at 20:00Z on 2026-12-12.
const START = Temporal.Instant.from(SATURDAY_DINNER.startsAt);

function reservation(status: ReservationStatus = 'confirmed'): Reservation {
  return Reservation.restore({
    id: testUuid(100),
    restaurantId: CASA_XANTAR.id,
    tableId: exampleTable('T1').id,
    customerId: ANA.id,
    partySize: PartySize.of(2),
    slot: TimeSlot.starting(START, 90),
    status,
  });
}

const ana = { kind: 'customer', customerId: ANA.id } as const;
const xoan = { kind: 'customer', customerId: XOAN.id } as const;

describe('assertMayCancel', () => {
  describe('given a customer and their own reservation', () => {
    describe('when it starts in more than 2 hours', () => {
      it('should allow it', () => {
        expect(() => {
          assertMayCancel(ana, reservation(), START.subtract({ hours: 3 }));
        }).not.toThrow();
      });
    });

    describe('when it starts in exactly 2 hours', () => {
      it('should still allow it', () => {
        expect(() => {
          assertMayCancel(ana, reservation(), START.subtract({ hours: 2 }));
        }).not.toThrow();
      });
    });

    describe('when it starts in less than 2 hours', () => {
      it('should say it is too late', () => {
        expect(() => {
          assertMayCancel(ana, reservation(), START.subtract({ hours: 1 }));
        }).toThrow(TooLateToCancelError);
      });
    });
  });

  describe('given a customer and the reservation of another customer', () => {
    describe('when they try to cancel it', () => {
      it('should answer as if it did not exist', () => {
        expect(() => {
          assertMayCancel(xoan, reservation(), START.subtract({ hours: 72 }));
        }).toThrow(ReservationNotFoundError);
      });
    });
  });

  describe('given staff or a service account', () => {
    describe('when the reservation starts in less than 2 hours', () => {
      it.each([
        ['staff', { kind: 'staff' }],
        ['a service account', { kind: 'service_account', serviceAccountId: VOICE_AGENT.id }],
      ] as const)('should let %s cancel it', (_name, actor) => {
        expect(() => {
          assertMayCancel(actor, reservation(), START.subtract({ minutes: 30 }));
        }).not.toThrow();
      });
    });
  });

  describe('given a reservation that is not active', () => {
    describe('when anyone tries to cancel it', () => {
      it.each(['cancelled', 'no_show'] as const)('should refuse a %s one', (status) => {
        expect(() => {
          assertMayCancel({ kind: 'staff' }, reservation(status), START.subtract({ hours: 72 }));
        }).toThrow(ReservationNotCancellableError);
      });
    });
  });
});
