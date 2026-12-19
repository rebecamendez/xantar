import { beforeEach, describe, expect, it } from 'vitest';
import { mock, mockReset } from 'vitest-mock-extended';

import type { NoShowHistoryPort } from '#modules/reservations/domain/ports/no-show-history.port.js';
import type { ReservationRepository } from '#modules/reservations/domain/ports/reservation-repository.port.js';
import {
  ReservationNotFoundError,
  ReservationNotMarkableError,
  ReservationNotStartedError,
} from '#modules/reservations/domain/reservation.errors.js';
import { Reservation } from '#modules/reservations/domain/reservation.js';
import { PartySize } from '#modules/reservations/domain/value-objects/party-size.js';
import { TimeSlot } from '#modules/reservations/domain/value-objects/time-slot.js';
import type { Clock } from '#shared/domain/clock.js';
import type { UnitOfWork } from '#shared/domain/unit-of-work.js';
import { MISSING_ID } from '#test/builders/prisma/ids.js';
import { ANA, CASA_XANTAR, exampleTable, SATURDAY_DINNER } from '#test/fixtures/casa-xantar.js';

import type { MarkNoShowCommand } from './mark-no-show.command.js';
import { MarkNoShowUseCase } from './mark-no-show.use-case.js';

// Ana's dinner starts at 20:00Z on 2026-12-12.
const RESERVATION_ID = '01900000-0000-7000-8000-000000003000';
const STARTED = Temporal.Instant.from('2026-12-12T20:15:00Z');

const anasDinner = Reservation.restore({
  id: RESERVATION_ID,
  restaurantId: CASA_XANTAR.id,
  tableId: exampleTable('T1').id,
  customerId: ANA.id,
  partySize: PartySize.of(2),
  slot: TimeSlot.starting(Temporal.Instant.from(SATURDAY_DINNER.startsAt), 90),
  status: 'confirmed',
});

const staffMark: MarkNoShowCommand = { restaurantId: CASA_XANTAR.id, reservationId: RESERVATION_ID };

describe('mark-no-show', { tags: ['acceptance'] }, () => {
  const reservations = mock<ReservationRepository>();
  const noShowHistory = mock<NoShowHistoryPort>();
  const unitOfWork = mock<UnitOfWork>();
  const clock = mock<Clock>();
  const useCase = new MarkNoShowUseCase(reservations, noShowHistory, unitOfWork, clock);

  beforeEach(() => {
    [reservations, noShowHistory, unitOfWork, clock].forEach((port) => {
      mockReset(port);
    });
    unitOfWork.run.mockImplementation((work) => work());
    clock.now.mockReturnValue(STARTED);
    reservations.findByIdForUpdate.calledWith(CASA_XANTAR.id, RESERVATION_ID).mockResolvedValue(anasDinner);
  });

  describe('given a confirmed reservation that has started', () => {
    describe('when staff mark it as a no-show', () => {
      it("should mark it and add one to the customer's no-shows", async () => {
        const result = await useCase.execute(staffMark);

        expect(result).toStrictEqual({ reservationId: RESERVATION_ID, status: 'no_show' });
        expect(reservations.save.mock.calls.map(([saved]) => saved.status)).toStrictEqual(['no_show']);
        expect(noShowHistory.recordNoShow.mock.calls).toStrictEqual([[ANA.id]]);
      });
    });
  });

  describe('given a reservation that has not started', () => {
    describe('when staff try to mark it', () => {
      it('should tell them it is too early', async () => {
        clock.now.mockReturnValue(Temporal.Instant.from('2026-12-12T19:59:00Z'));

        await expect(useCase.execute(staffMark)).rejects.toThrow(ReservationNotStartedError);
        expect(reservations.save.mock.calls).toHaveLength(0);
        expect(noShowHistory.recordNoShow.mock.calls).toHaveLength(0);
      });
    });
  });

  describe('given a reservation that is cancelled or already a no-show', () => {
    describe('when staff try to mark it', () => {
      it('should say it cannot be marked', async () => {
        reservations.findByIdForUpdate
          .calledWith(CASA_XANTAR.id, RESERVATION_ID)
          .mockResolvedValue(anasDinner.cancel());
        await expect(useCase.execute(staffMark)).rejects.toThrow(ReservationNotMarkableError);

        reservations.findByIdForUpdate
          .calledWith(CASA_XANTAR.id, RESERVATION_ID)
          .mockResolvedValue(anasDinner.markNoShow());
        await expect(useCase.execute(staffMark)).rejects.toThrow(ReservationNotMarkableError);

        expect(noShowHistory.recordNoShow.mock.calls).toHaveLength(0);
      });
    });
  });

  describe('given a reservation of another restaurant, or one that does not exist', () => {
    describe('when staff try to mark it', () => {
      it('should answer the same: not found', async () => {
        const otherRestaurant = { ...staffMark, restaurantId: MISSING_ID };
        const missing = { ...staffMark, reservationId: MISSING_ID };

        await expect(useCase.execute(otherRestaurant)).rejects.toThrow(ReservationNotFoundError);
        await expect(useCase.execute(missing)).rejects.toThrow(ReservationNotFoundError);
        expect(reservations.save.mock.calls).toHaveLength(0);
      });
    });
  });
});
