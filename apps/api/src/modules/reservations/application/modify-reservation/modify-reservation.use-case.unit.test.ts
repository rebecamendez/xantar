import { beforeEach, describe, expect, it } from 'vitest';
import { mock, mockReset } from 'vitest-mock-extended';

import type { ReservationRepository } from '#modules/reservations/domain/ports/reservation-repository.port.js';
import type { RestaurantCatalogPort } from '#modules/reservations/domain/ports/restaurant-catalog.port.js';
import {
  NoTableAvailableError,
  OutsideOpenShiftError,
  ReservationNotFoundError,
  ReservationNotModifiableError,
  TooLateToModifyError,
} from '#modules/reservations/domain/reservation.errors.js';
import { Reservation } from '#modules/reservations/domain/reservation.js';
import { PartySize } from '#modules/reservations/domain/value-objects/party-size.js';
import { TimeSlot } from '#modules/reservations/domain/value-objects/time-slot.js';
import type { Clock } from '#shared/domain/clock.js';
import type { DebugLogger } from '#shared/domain/debug-logger.js';
import type { UnitOfWork } from '#shared/domain/unit-of-work.js';
import { MISSING_ID } from '#test/builders/prisma/ids.js';
import { bookableRestaurant } from '#test/fixtures/bookable-restaurant.fixture.js';
import { ANA, CASA_XANTAR, exampleTable, SATURDAY_DINNER, XOAN } from '#test/fixtures/casa-xantar.js';

import type { ModifyReservationCommand } from './modify-reservation.command.js';
import { ModifyReservationUseCase } from './modify-reservation.use-case.js';

// Casa Xantar has T1 and T2 (2 seats) and T3 (4 seats) inside, and P2 (4 seats) on the terrace.
// The clock is frozen on 2026-12-01; 2026-12-12 is a Saturday, and dinner is at 21:00 in Madrid.

const RESERVATION_ID = '01900000-0000-7000-8000-000000003000';

const casaXantar = bookableRestaurant({ tables: ['T1', 'T2', 'T3', 'P2'].map((code) => exampleTable(code)) });

const anasDinner = Reservation.restore({
  id: RESERVATION_ID,
  restaurantId: CASA_XANTAR.id,
  tableId: exampleTable('T1').id,
  customerId: ANA.id,
  partySize: PartySize.of(2),
  slot: TimeSlot.starting(Temporal.Instant.from(SATURDAY_DINNER.startsAt), 90),
  status: 'confirmed',
});

const anaChangesIt: ModifyReservationCommand = {
  actor: { kind: 'customer', customerId: ANA.id },
  restaurantId: CASA_XANTAR.id,
  reservationId: RESERVATION_ID,
  partySize: 3,
  time: '21:30',
};

describe('modify-reservation', { tags: ['acceptance'] }, () => {
  const reservations = mock<ReservationRepository>();
  const restaurants = mock<RestaurantCatalogPort>();
  const unitOfWork = mock<UnitOfWork>();
  const clock = mock<Clock>();
  const log = mock<DebugLogger>();
  const useCase = new ModifyReservationUseCase(reservations, restaurants, unitOfWork, clock, log);

  beforeEach(() => {
    [reservations, restaurants, unitOfWork, clock, log].forEach((port) => {
      mockReset(port);
    });
    unitOfWork.run.mockImplementation((work) => work());
    clock.now.mockReturnValue(Temporal.Instant.from('2026-12-01T10:00:00Z'));
    restaurants.findBookableRestaurant.calledWith(CASA_XANTAR.id).mockResolvedValue(casaXantar);
    reservations.findByIdForUpdate.calledWith(CASA_XANTAR.id, RESERVATION_ID).mockResolvedValue(anasDinner);
    reservations.findActiveOverlapping.mockResolvedValue([anasDinner]);
  });

  function occupy(...codes: string[]): void {
    const others = codes.map((code, index) =>
      Reservation.restore({
        id: `01900000-0000-7000-8000-00000000310${String(index)}`,
        restaurantId: CASA_XANTAR.id,
        tableId: exampleTable(code).id,
        customerId: XOAN.id,
        partySize: PartySize.of(2),
        slot: TimeSlot.starting(Temporal.Instant.from('2026-12-12T20:30:00Z'), 90),
        status: 'confirmed',
      }),
    );
    reservations.findActiveOverlapping.mockResolvedValue([anasDinner, ...others]);
  }

  describe('given an active reservation of the customer that starts in more than 2 hours', () => {
    describe('when they change its time and party size and a table fits', () => {
      it('should assign the table again and save the change', async () => {
        occupy('P2');

        const result = await useCase.execute(anaChangesIt);

        expect(result).toStrictEqual({
          reservationId: RESERVATION_ID,
          tableCode: 'T3',
          status: 'confirmed',
          startsAt: Temporal.Instant.from('2026-12-12T20:30:00Z'),
          endsAt: Temporal.Instant.from('2026-12-12T22:00:00Z'),
          timeZone: 'Europe/Madrid',
        });
        const saved = reservations.save.mock.calls.map(([reservation]) => reservation);
        expect(saved).toHaveLength(1);
        expect(saved[0]).toMatchObject({ id: RESERVATION_ID, tableId: exampleTable('T3').id, status: 'confirmed' });
        expect(saved[0]?.partySize.value).toBe(3);
      });
    });

    describe('when only its own table fits the new time', () => {
      it('should keep that table: it does not compete with itself', async () => {
        occupy('T2');

        const result = await useCase.execute({ ...anaChangesIt, partySize: 2, time: '21:30' });

        expect(result.tableCode).toBe('T1');
      });
    });

    describe('when only a table of another zone fits the new party', () => {
      it('should move it there: the zone is not kept', async () => {
        const result = await useCase.execute(anaChangesIt);

        expect(result.tableCode).toBe('P2');
      });
    });

    describe('when no table fits the new time and party size', () => {
      it('should refuse it and leave the reservation as it was', async () => {
        occupy('T3', 'P2');

        await expect(useCase.execute(anaChangesIt)).rejects.toThrow(NoTableAvailableError);
        expect(reservations.save.mock.calls).toHaveLength(0);
      });
    });

    describe('when the new time is outside the open shifts', () => {
      it('should refuse it', async () => {
        await expect(useCase.execute({ ...anaChangesIt, time: '18:00' })).rejects.toThrow(OutsideOpenShiftError);
        expect(reservations.save.mock.calls).toHaveLength(0);
      });
    });
  });

  describe('given a reservation of the customer that starts in less than 2 hours', () => {
    beforeEach(() => {
      clock.now.mockReturnValue(Temporal.Instant.from('2026-12-12T18:30:00Z'));
    });

    describe('when the customer tries to change it', () => {
      it('should tell them it is too late', async () => {
        await expect(useCase.execute(anaChangesIt)).rejects.toThrow(TooLateToModifyError);
        expect(reservations.save.mock.calls).toHaveLength(0);
      });
    });

    describe('when staff change it', () => {
      it('should change it', async () => {
        const result = await useCase.execute({ ...anaChangesIt, actor: { kind: 'staff' } });

        expect(result.status).toBe('confirmed');
      });
    });
  });

  describe('given a reservation of another customer, or one that does not exist', () => {
    describe('when a customer tries to change it', () => {
      it('should answer the same: not found', async () => {
        const others = { ...anaChangesIt, actor: { kind: 'customer', customerId: XOAN.id } } as const;
        const missing = { ...anaChangesIt, reservationId: MISSING_ID };

        await expect(useCase.execute(others)).rejects.toThrow(ReservationNotFoundError);
        await expect(useCase.execute(missing)).rejects.toThrow(ReservationNotFoundError);
        expect(reservations.save.mock.calls).toHaveLength(0);
      });
    });
  });

  describe('given a reservation that is cancelled', () => {
    describe('when anyone tries to change it', () => {
      it('should say it cannot be modified', async () => {
        reservations.findByIdForUpdate
          .calledWith(CASA_XANTAR.id, RESERVATION_ID)
          .mockResolvedValue(anasDinner.cancel());

        await expect(useCase.execute(anaChangesIt)).rejects.toThrow(ReservationNotModifiableError);
      });
    });
  });
});
