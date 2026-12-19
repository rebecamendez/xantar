import { beforeEach, describe, expect, it } from 'vitest';
import { mock, mockReset } from 'vitest-mock-extended';

import type { NoShowHistoryPort } from '#modules/reservations/domain/ports/no-show-history.port.js';
import type { ReservationRepository } from '#modules/reservations/domain/ports/reservation-repository.port.js';
import type { RestaurantCatalogPort } from '#modules/reservations/domain/ports/restaurant-catalog.port.js';
import {
  CustomerBlockedError,
  CustomerNotFoundError,
  InvalidReservationTimeError,
  MisalignedStartTimeError,
  NoTableAvailableError,
  NotYourReservationError,
  OutsideOpenShiftError,
  PartyTooLargeError,
  ReservationInThePastError,
  RestaurantNotFoundError,
} from '#modules/reservations/domain/reservation.errors.js';
import { Reservation } from '#modules/reservations/domain/reservation.js';
import { PartySize } from '#modules/reservations/domain/value-objects/party-size.js';
import { TimeSlot } from '#modules/reservations/domain/value-objects/time-slot.js';
import type { Clock } from '#shared/domain/clock.js';
import type { DebugLogger } from '#shared/domain/debug-logger.js';
import type { IdGenerator } from '#shared/domain/id-generator.js';
import { MISSING_ID } from '#test/builders/prisma/ids.js';
import { bookableRestaurant } from '#test/fixtures/bookable-restaurant.fixture.js';
import { ANA, CASA_XANTAR, exampleTable, SATURDAY_DINNER, VOICE_AGENT, XOAN } from '#test/fixtures/casa-xantar.js';

import type { CreateReservationCommand, CreateReservationResult } from './create-reservation.command.js';
import { CreateReservationUseCase } from './create-reservation.use-case.js';

// Casa Xantar has T1 and T2 (2 seats) and T3 (4 seats) inside, and P2 (4 seats) on the terrace.
// The clock is frozen on 2026-12-01; 2026-12-12 is a Saturday.

const RESERVATION_ID = '01900000-0000-7000-8000-000000003000';
const TAKEN_RESERVATION_ID = '01900000-0000-7000-8000-000000003001';

const casaXantar = bookableRestaurant({
  tables: ['T1', 'T2', 'T3', 'P2'].map((code) => exampleTable(code)),
});

const anaBooksSaturdayDinner: CreateReservationCommand = {
  actor: { kind: 'customer', customerId: ANA.id },
  restaurantId: CASA_XANTAR.id,
  customerId: ANA.id,
  partySize: 2,
  date: SATURDAY_DINNER.date,
  time: SATURDAY_DINNER.time,
};

describe('create-reservation', { tags: ['acceptance'] }, () => {
  const reservations = mock<ReservationRepository>();
  const restaurants = mock<RestaurantCatalogPort>();
  const noShowHistory = mock<NoShowHistoryPort>();
  const clock = mock<Clock>();
  const ids = mock<IdGenerator>();
  const log = mock<DebugLogger>();
  const useCase = new CreateReservationUseCase(reservations, restaurants, noShowHistory, clock, ids, log);

  beforeEach(() => {
    [reservations, restaurants, noShowHistory, clock, ids, log].forEach((port) => {
      mockReset(port);
    });
    clock.now.mockReturnValue(Temporal.Instant.from('2026-12-01T10:00:00Z'));
    ids.next.mockReturnValue(RESERVATION_ID);
    restaurants.findBookableRestaurant.calledWith(CASA_XANTAR.id).mockResolvedValue(casaXantar);
    noShowHistory.findNoShowCount.calledWith(ANA.id).mockResolvedValue(0);
    noShowHistory.findNoShowCount.calledWith(XOAN.id).mockResolvedValue(0);
    reservations.findActiveOverlapping.mockResolvedValue([]);
  });

  function book(overrides: Partial<CreateReservationCommand> = {}): Promise<CreateReservationResult> {
    return useCase.execute({ ...anaBooksSaturdayDinner, ...overrides });
  }

  function tableTaken(code: string): void {
    const taken = Reservation.restore({
      id: TAKEN_RESERVATION_ID,
      restaurantId: CASA_XANTAR.id,
      tableId: exampleTable(code).id,
      customerId: XOAN.id,
      partySize: PartySize.of(2),
      slot: TimeSlot.starting(Temporal.Instant.from(SATURDAY_DINNER.startsAt), CASA_XANTAR.reservationDurationMinutes),
      status: 'confirmed',
    });
    reservations.findActiveOverlapping.mockResolvedValue([taken]);
  }

  function savedReservation(): Reservation {
    const [call] = reservations.save.mock.calls;
    if (!call) throw new Error('No reservation was saved');
    return call[0];
  }

  async function expectRefused(attempt: Promise<unknown>, error: new (...args: never[]) => Error): Promise<void> {
    await expect(attempt).rejects.toThrow(error);
    expect(reservations.save.mock.calls).toHaveLength(0);
  }

  describe('given Casa Xantar with every table free', () => {
    describe('when a customer books for themselves', () => {
      it('should confirm the smallest table that fits the party', async () => {
        const result = await book();

        expect(result).toStrictEqual({
          reservationId: RESERVATION_ID,
          tableCode: 'T1',
          status: 'confirmed',
          startsAt: Temporal.Instant.from(SATURDAY_DINNER.startsAt),
          endsAt: Temporal.Instant.from(SATURDAY_DINNER.endsAt),
          timeZone: CASA_XANTAR.timeZone,
        });
        expect(savedReservation()).toMatchObject({
          id: RESERVATION_ID,
          restaurantId: CASA_XANTAR.id,
          tableId: exampleTable('T1').id,
          customerId: ANA.id,
          status: 'confirmed',
        });
      });
    });

    describe('when a service account books on behalf of a customer', () => {
      it('should book it for that customer', async () => {
        await book({ actor: { kind: 'service_account', serviceAccountId: VOICE_AGENT.id }, customerId: XOAN.id });

        expect(savedReservation().customerId).toBe(XOAN.id);
      });
    });

    describe('when a customer asks for the terrace', () => {
      it('should book a terrace table, even if a smaller one is free inside', async () => {
        const result = await book({ zone: 'terrace' });

        expect(result.tableCode).toBe('P2');
      });
    });

    describe('when a customer books for someone else', () => {
      it('should refuse it', async () => {
        await expectRefused(book({ customerId: XOAN.id }), NotYourReservationError);
      });
    });

    describe('when the party is bigger than every table', () => {
      it('should refuse it, since tables are never combined', async () => {
        await expectRefused(book({ partySize: 6 }), PartyTooLargeError);
      });
    });

    describe('when the requested time is outside every open shift', () => {
      it('should refuse it', async () => {
        await expectRefused(book({ time: '18:00' }), OutsideOpenShiftError);
      });
    });

    describe('when the requested time has already passed', () => {
      it('should refuse it', async () => {
        await expectRefused(book({ date: '2026-11-28' }), ReservationInThePastError);
      });
    });

    describe('when the requested time is not on a 15-minute slot', () => {
      it('should refuse it', async () => {
        await expectRefused(book({ time: '21:10' }), MisalignedStartTimeError);
      });
    });

    describe('when the requested date does not exist', () => {
      it('should refuse it', async () => {
        await expectRefused(book({ date: '2026-02-30' }), InvalidReservationTimeError);
      });
    });

    describe('when the restaurant does not exist', () => {
      it('should report it', async () => {
        restaurants.findBookableRestaurant.calledWith(MISSING_ID).mockResolvedValue(null);

        await expectRefused(book({ restaurantId: MISSING_ID }), RestaurantNotFoundError);
      });
    });

    describe('when the customer does not exist', () => {
      it('should report it', async () => {
        noShowHistory.findNoShowCount.calledWith(MISSING_ID).mockResolvedValue(null);
        const serviceAccount = { kind: 'service_account', serviceAccountId: VOICE_AGENT.id } as const;

        await expectRefused(book({ actor: serviceAccount, customerId: MISSING_ID }), CustomerNotFoundError);
      });
    });
  });

  describe('given the smallest table is already taken at that time', () => {
    describe('when a customer books the same slot', () => {
      it('should give them the next free table', async () => {
        tableTaken('T1');

        const result = await book();

        expect(result.tableCode).toBe('T2');
      });
    });
  });

  describe('given every dining room table that fits the party is taken', () => {
    describe('when a party of 4 books the dining room', () => {
      it('should report that no table is available', async () => {
        tableTaken('T3');

        await expectRefused(book({ partySize: 4, zone: 'dining_room' }), NoTableAvailableError);
      });
    });
  });

  describe('given a customer with three no-shows', () => {
    describe('when they try to book', () => {
      it('should refuse it', async () => {
        noShowHistory.findNoShowCount.calledWith(ANA.id).mockResolvedValue(3);

        await expectRefused(book(), CustomerBlockedError);
      });
    });
  });
});
