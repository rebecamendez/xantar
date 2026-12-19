import { beforeEach, describe, expect, it } from 'vitest';
import { mock, mockReset } from 'vitest-mock-extended';

import type { ReservationRepository } from '#modules/reservations/domain/ports/reservation-repository.port.js';
import type { RestaurantCatalogPort } from '#modules/reservations/domain/ports/restaurant-catalog.port.js';
import {
  InvalidPartySizeError,
  InvalidReservationTimeError,
  RestaurantNotFoundError,
} from '#modules/reservations/domain/reservation.errors.js';
import { Reservation } from '#modules/reservations/domain/reservation.js';
import { PartySize } from '#modules/reservations/domain/value-objects/party-size.js';
import { TimeSlot } from '#modules/reservations/domain/value-objects/time-slot.js';
import type { Clock } from '#shared/domain/clock.js';
import { MISSING_ID } from '#test/builders/prisma/ids.js';
import { bookableRestaurant } from '#test/fixtures/bookable-restaurant.fixture.js';
import { ANA, CASA_XANTAR, exampleTable, SATURDAY_DINNER, XOAN } from '#test/fixtures/casa-xantar.js';

import type { CheckAvailabilityQuery, CheckAvailabilityResult } from './check-availability.query.js';
import { CheckAvailabilityUseCase } from './check-availability.use-case.js';

// Casa Xantar has T1 and T2 (2 seats) and T3 (4 seats) inside, and P2 (4 seats) on the terrace.
// The clock is frozen on 2026-12-01; 2026-12-12 is a Saturday.

const casaXantar = bookableRestaurant({
  tables: ['T1', 'T2', 'T3', 'P2'].map((code) => exampleTable(code)),
});

const anaAsksForSaturdayDinner: CheckAvailabilityQuery = {
  actor: { kind: 'customer', customerId: ANA.id },
  restaurantId: CASA_XANTAR.id,
  partySize: 2,
  date: SATURDAY_DINNER.date,
  time: SATURDAY_DINNER.time,
};

describe('check-availability', { tags: ['acceptance'] }, () => {
  const reservations = mock<ReservationRepository>();
  const restaurants = mock<RestaurantCatalogPort>();
  const clock = mock<Clock>();
  const useCase = new CheckAvailabilityUseCase(reservations, restaurants, clock);

  beforeEach(() => {
    [reservations, restaurants, clock].forEach((port) => {
      mockReset(port);
    });
    clock.now.mockReturnValue(Temporal.Instant.from('2026-12-01T10:00:00Z'));
    restaurants.findBookableRestaurant.calledWith(CASA_XANTAR.id).mockResolvedValue(casaXantar);
    reservations.findActiveOverlapping.mockResolvedValue([]);
  });

  function check(overrides: Partial<CheckAvailabilityQuery> = {}): Promise<CheckAvailabilityResult> {
    return useCase.execute({ ...anaAsksForSaturdayDinner, ...overrides });
  }

  function tablesTaken(...codes: string[]): void {
    const taken = codes.map((code, index) =>
      Reservation.restore({
        id: `01900000-0000-7000-8000-00000000300${String(index)}`,
        restaurantId: CASA_XANTAR.id,
        tableId: exampleTable(code).id,
        customerId: XOAN.id,
        partySize: PartySize.of(2),
        slot: TimeSlot.starting(
          Temporal.Instant.from(SATURDAY_DINNER.startsAt),
          CASA_XANTAR.reservationDurationMinutes,
        ),
        status: 'confirmed',
      }),
    );
    reservations.findActiveOverlapping.mockResolvedValue(taken);
  }

  describe('given a free table that fits the party in an open shift', () => {
    describe('when a customer checks availability', () => {
      it('should answer yes', async () => {
        expect(await check()).toStrictEqual({ available: true });
      });
    });
  });

  describe('given Casa Xantar with every table free', () => {
    describe('when the time is outside every open shift', () => {
      it('should answer no, because the restaurant is closed then', async () => {
        expect(await check({ time: '18:00' })).toStrictEqual({
          available: false,
          reason: 'reservation.outside_open_shift',
        });
      });
    });

    describe('when the party is bigger than every table', () => {
      it('should answer no, because no table fits the party', async () => {
        expect(await check({ partySize: 6 })).toStrictEqual({
          available: false,
          reason: 'reservation.party_too_large',
        });
      });
    });

    describe('when the time has already passed', () => {
      it('should answer no, because the time is not valid', async () => {
        expect(await check({ date: '2026-11-28' })).toStrictEqual({
          available: false,
          reason: 'reservation.in_the_past',
        });
      });
    });

    describe('when the time is not on a 15-minute slot', () => {
      it('should answer no, because the time is not valid', async () => {
        expect(await check({ time: '21:10' })).toStrictEqual({
          available: false,
          reason: 'reservation.misaligned_start_time',
        });
      });
    });

    describe('when the date does not exist', () => {
      it('should refuse the question', async () => {
        await expect(check({ date: '2026-02-30' })).rejects.toThrow(InvalidReservationTimeError);
      });
    });

    describe('when the party size is not a whole number of at least 1', () => {
      it('should refuse the question', async () => {
        await expect(check({ partySize: 0 })).rejects.toThrow(InvalidPartySizeError);
      });
    });

    describe('when the restaurant does not exist', () => {
      it('should report it', async () => {
        restaurants.findBookableRestaurant.calledWith(MISSING_ID).mockResolvedValue(null);

        await expect(check({ restaurantId: MISSING_ID })).rejects.toThrow(RestaurantNotFoundError);
      });
    });
  });

  describe('given every table that fits the party is taken in that time slot', () => {
    describe('when a party of 4 checks availability', () => {
      it('should answer no, because the restaurant is full then', async () => {
        tablesTaken('T3', 'P2');

        expect(await check({ partySize: 4 })).toStrictEqual({
          available: false,
          reason: 'reservation.no_table_available',
        });
      });
    });
  });

  describe('given the only table that fits is held by the reservation being changed', () => {
    const heldId = '01900000-0000-7000-8000-000000003000';

    describe('when that reservation is left out', () => {
      it('should count its table as free', async () => {
        tablesTaken('T3', 'P2');

        expect(await check({ partySize: 4, ignoreReservationId: heldId, actor: { kind: 'staff' } })).toStrictEqual({
          available: true,
        });
      });
    });

    describe("when a customer names another customer's reservation", () => {
      it('should still count its table as taken', async () => {
        tablesTaken('T3', 'P2');

        expect(await check({ partySize: 4, ignoreReservationId: heldId })).toStrictEqual({
          available: false,
          reason: 'reservation.no_table_available',
        });
      });
    });
  });

  describe('given the dining room is full and the terrace is free', () => {
    describe('when a zone is asked for', () => {
      it('should count only the tables in that zone', async () => {
        tablesTaken('T1', 'T2', 'T3');

        expect(await check({ zone: 'terrace' })).toStrictEqual({ available: true });
        expect(await check({ zone: 'dining_room' })).toStrictEqual({
          available: false,
          reason: 'reservation.no_table_available',
        });
      });
    });
  });
});
