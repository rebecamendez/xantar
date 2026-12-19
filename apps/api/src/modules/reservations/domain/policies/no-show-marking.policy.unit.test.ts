import { describe, expect, it } from 'vitest';

import { testUuid } from '#test/builders/prisma/ids.js';
import { ANA, CASA_XANTAR, exampleTable, SATURDAY_DINNER } from '#test/fixtures/casa-xantar.js';

import { ReservationNotMarkableError, ReservationNotStartedError } from '../reservation.errors.js';
import { Reservation, RESERVATION_STATUSES, type ReservationStatus } from '../reservation.js';
import { PartySize } from '../value-objects/party-size.js';
import { TimeSlot } from '../value-objects/time-slot.js';
import { assertMayMarkNoShow } from './no-show-marking.policy.js';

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

describe('assertMayMarkNoShow', () => {
  describe('given a confirmed reservation', () => {
    describe('when it has started', () => {
      it('should allow it', () => {
        expect(() => {
          assertMayMarkNoShow(reservation(), START.add({ minutes: 5 }));
        }).not.toThrow();
      });
    });

    describe('when it starts right now', () => {
      it('should allow it', () => {
        expect(() => {
          assertMayMarkNoShow(reservation(), START);
        }).not.toThrow();
      });
    });

    describe('when it has not started', () => {
      it('should say it is too early', () => {
        expect(() => {
          assertMayMarkNoShow(reservation(), START.subtract({ minutes: 1 }));
        }).toThrow(ReservationNotStartedError);
      });
    });
  });

  describe('given a reservation that is not confirmed', () => {
    describe.each(RESERVATION_STATUSES.filter((status) => status !== 'confirmed'))('when it is %s', (status) => {
      it('should say it cannot be marked, even before it starts', () => {
        expect(() => {
          assertMayMarkNoShow(reservation(status), START.subtract({ hours: 1 }));
        }).toThrow(ReservationNotMarkableError);
      });
    });
  });
});
