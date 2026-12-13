import { describe, expect, it } from 'vitest';

import { testUuid } from '#test/builders/prisma/ids.js';
import { ANA, CASA_XANTAR, exampleTable, SATURDAY_DINNER } from '#test/fixtures/casa-xantar.js';

import { Reservation } from './reservation.js';
import { PartySize } from './value-objects/party-size.js';
import { TimeSlot } from './value-objects/time-slot.js';

const props = {
  id: testUuid(100),
  restaurantId: CASA_XANTAR.id,
  tableId: exampleTable('T1').id,
  customerId: ANA.id,
  partySize: PartySize.of(2),
  slot: TimeSlot.starting(Temporal.Instant.from(SATURDAY_DINNER.startsAt), 90),
};

describe('Reservation', () => {
  describe('given valid reservation data', () => {
    describe('when it is created', () => {
      it('should be confirmed and hold its table', () => {
        const reservation = Reservation.create(props);

        expect(reservation.status).toBe('confirmed');
        expect(reservation.isActive()).toBe(true);
      });
    });
  });

  describe('given a stored reservation', () => {
    describe('when it is restored with each status', () => {
      it.each([
        ['pending', true],
        ['confirmed', true],
        ['cancelled', false],
        ['no_show', false],
      ] as const)('should say a %s reservation holds its table: %s', (status, active) => {
        expect(Reservation.restore({ ...props, status }).isActive()).toBe(active);
      });
    });
  });
});
