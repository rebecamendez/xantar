import { describe, expect, it } from 'vitest';

import { testUuid } from '#test/builders/prisma/ids.js';
import { ANA, CASA_XANTAR, exampleTable, SATURDAY_DINNER, XOAN } from '#test/fixtures/casa-xantar.js';

import {
  ReservationNotFoundError,
  ReservationNotModifiableError,
  TooLateToModifyError,
} from '../reservation.errors.js';
import { Reservation, type ReservationStatus } from '../reservation.js';
import { PartySize } from '../value-objects/party-size.js';
import { TimeSlot } from '../value-objects/time-slot.js';
import { assertMayModify } from './modification.policy.js';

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

describe('assertMayModify', () => {
  describe('given a customer and their own reservation', () => {
    describe('when it starts in more than 2 hours', () => {
      it('should allow it', () => {
        expect(() => {
          assertMayModify(ana, reservation(), START.subtract({ hours: 3 }));
        }).not.toThrow();
      });
    });

    describe('when it starts in less than 2 hours', () => {
      it('should say it is too late', () => {
        expect(() => {
          assertMayModify(ana, reservation(), START.subtract({ hours: 1 }));
        }).toThrow(TooLateToModifyError);
      });
    });
  });

  describe('given staff', () => {
    describe('when the reservation starts in less than 2 hours', () => {
      it('should allow it', () => {
        expect(() => {
          assertMayModify({ kind: 'staff' }, reservation(), START.subtract({ hours: 1 }));
        }).not.toThrow();
      });
    });
  });

  describe('given another customer', () => {
    describe('when they try to modify it', () => {
      it('should answer not found', () => {
        expect(() => {
          assertMayModify(xoan, reservation(), START.subtract({ hours: 3 }));
        }).toThrow(ReservationNotFoundError);
      });
    });
  });

  describe('given a reservation that is not active', () => {
    describe('when anyone tries to modify it', () => {
      it.each<ReservationStatus>(['cancelled', 'no_show'])('should refuse a %s one', (status) => {
        expect(() => {
          assertMayModify({ kind: 'staff' }, reservation(status), START.subtract({ hours: 3 }));
        }).toThrow(ReservationNotModifiableError);
      });
    });
  });
});
