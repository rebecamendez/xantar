import { beforeEach, describe, expect, it } from 'vitest';
import { mock, mockReset } from 'vitest-mock-extended';

import type { ReservationRepository } from '#modules/reservations/domain/ports/reservation-repository.port.js';
import { Reservation } from '#modules/reservations/domain/reservation.js';
import { PartySize } from '#modules/reservations/domain/value-objects/party-size.js';
import { TimeSlot } from '#modules/reservations/domain/value-objects/time-slot.js';
import type { Clock } from '#shared/domain/clock.js';
import { ANA, CASA_XANTAR, exampleTable, SATURDAY_DINNER } from '#test/fixtures/casa-xantar.js';

import { GetTableUsageUseCase } from './get-table-usage.use-case.js';

const NOW = Temporal.Instant.from('2026-12-01T10:00:00Z');
const table = exampleTable('T1');

function reservationOf(id: string, partySize: number): Reservation {
  return Reservation.restore({
    id,
    restaurantId: CASA_XANTAR.id,
    tableId: table.id,
    customerId: ANA.id,
    partySize: PartySize.of(partySize),
    slot: TimeSlot.starting(Temporal.Instant.from(SATURDAY_DINNER.startsAt), 90),
    status: 'confirmed',
  });
}

describe('get-table-usage', { tags: ['acceptance'] }, () => {
  const reservations = mock<ReservationRepository>();
  const clock = mock<Clock>();
  const useCase = new GetTableUsageUseCase(reservations, clock);

  beforeEach(() => {
    [reservations, clock].forEach((port) => {
      mockReset(port);
    });
    clock.now.mockReturnValue(NOW);
  });

  describe('given a table with two active reservations to come', () => {
    describe('when its usage is asked', () => {
      it('should count them and give the largest party', async () => {
        reservations.findActiveOfTableEndingAfter
          .calledWith(CASA_XANTAR.id, table.id, NOW)
          .mockResolvedValue([
            reservationOf('01900000-0000-7000-8000-000000003001', 2),
            reservationOf('01900000-0000-7000-8000-000000003002', 4),
          ]);

        const result = await useCase.execute({ restaurantId: CASA_XANTAR.id, tableId: table.id });

        expect(result).toStrictEqual({ reservations: 2, largestPartySize: 4 });
      });
    });
  });

  describe('given a table with nothing to come', () => {
    describe('when its usage is asked', () => {
      it('should say it is unused', async () => {
        reservations.findActiveOfTableEndingAfter.mockResolvedValue([]);

        const result = await useCase.execute({ restaurantId: CASA_XANTAR.id, tableId: table.id });

        expect(result).toStrictEqual({ reservations: 0, largestPartySize: 0 });
      });
    });
  });
});
