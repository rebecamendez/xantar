import { beforeEach, describe, expect, it } from 'vitest';
import { mock, mockReset } from 'vitest-mock-extended';

import type { ReservationRepository } from '#modules/reservations/domain/ports/reservation-repository.port.js';
import {
  ReservationNotCancellableError,
  ReservationNotFoundError,
  TooLateToCancelError,
} from '#modules/reservations/domain/reservation.errors.js';
import { Reservation } from '#modules/reservations/domain/reservation.js';
import { PartySize } from '#modules/reservations/domain/value-objects/party-size.js';
import { TimeSlot } from '#modules/reservations/domain/value-objects/time-slot.js';
import type { Clock } from '#shared/domain/clock.js';
import type { UnitOfWork } from '#shared/domain/unit-of-work.js';
import { MISSING_ID } from '#test/builders/prisma/ids.js';
import { ANA, CASA_XANTAR, exampleTable, SATURDAY_DINNER, XOAN } from '#test/fixtures/casa-xantar.js';

import type { CancelReservationCommand } from './cancel-reservation.command.js';
import { CancelReservationUseCase } from './cancel-reservation.use-case.js';

// Ana's dinner starts at 20:00Z on 2026-12-12.
const RESERVATION_ID = '01900000-0000-7000-8000-000000003000';

const anasDinner = Reservation.restore({
  id: RESERVATION_ID,
  restaurantId: CASA_XANTAR.id,
  tableId: exampleTable('T1').id,
  customerId: ANA.id,
  partySize: PartySize.of(2),
  slot: TimeSlot.starting(Temporal.Instant.from(SATURDAY_DINNER.startsAt), 90),
  status: 'confirmed',
});

const anaCancels: CancelReservationCommand = {
  actor: { kind: 'customer', customerId: ANA.id },
  restaurantId: CASA_XANTAR.id,
  reservationId: RESERVATION_ID,
};

describe('cancel-reservation', { tags: ['acceptance'] }, () => {
  const reservations = mock<ReservationRepository>();
  const unitOfWork = mock<UnitOfWork>();
  const clock = mock<Clock>();
  const useCase = new CancelReservationUseCase(reservations, unitOfWork, clock);

  beforeEach(() => {
    [reservations, unitOfWork, clock].forEach((port) => {
      mockReset(port);
    });
    unitOfWork.run.mockImplementation((work) => work());
    clock.now.mockReturnValue(Temporal.Instant.from('2026-12-01T10:00:00Z'));
    reservations.findByIdForUpdate.calledWith(CASA_XANTAR.id, RESERVATION_ID).mockResolvedValue(anasDinner);
  });

  describe('given an active reservation of the customer that starts in more than 2 hours', () => {
    describe('when they cancel it', () => {
      it('should cancel it and free its table', async () => {
        const result = await useCase.execute(anaCancels);

        expect(result).toStrictEqual({ reservationId: RESERVATION_ID, status: 'cancelled' });
        expect(reservations.save.mock.calls.map(([saved]) => saved.status)).toStrictEqual(['cancelled']);
      });
    });
  });

  describe('given a reservation of the customer that starts in less than 2 hours', () => {
    beforeEach(() => {
      clock.now.mockReturnValue(Temporal.Instant.from('2026-12-12T18:30:00Z'));
    });

    describe('when the customer tries to cancel it', () => {
      it('should tell them it is too late', async () => {
        await expect(useCase.execute(anaCancels)).rejects.toThrow(TooLateToCancelError);
        expect(reservations.save.mock.calls).toHaveLength(0);
      });
    });

    describe('when staff cancel it', () => {
      it('should cancel it', async () => {
        const result = await useCase.execute({ ...anaCancels, actor: { kind: 'staff' } });

        expect(result.status).toBe('cancelled');
      });
    });
  });

  describe('given a reservation of another customer, or one that does not exist', () => {
    describe('when a customer tries to cancel it', () => {
      it('should answer the same: not found', async () => {
        const others = { ...anaCancels, actor: { kind: 'customer', customerId: XOAN.id } } as const;
        const missing = { ...anaCancels, reservationId: MISSING_ID };

        await expect(useCase.execute(others)).rejects.toThrow(ReservationNotFoundError);
        await expect(useCase.execute(missing)).rejects.toThrow(ReservationNotFoundError);
        expect(reservations.save.mock.calls).toHaveLength(0);
      });
    });
  });

  describe('given a reservation that is already cancelled', () => {
    describe('when anyone tries to cancel it', () => {
      it('should say it cannot be cancelled', async () => {
        reservations.findByIdForUpdate
          .calledWith(CASA_XANTAR.id, RESERVATION_ID)
          .mockResolvedValue(anasDinner.cancel());

        await expect(useCase.execute(anaCancels)).rejects.toThrow(ReservationNotCancellableError);
      });
    });
  });
});
