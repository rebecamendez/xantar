import { beforeEach, describe, expect, it } from 'vitest';
import { matches, mock, mockReset } from 'vitest-mock-extended';

import type {
  CustomerReservationsPageQuery,
  ReservationRepository,
} from '#modules/reservations/domain/ports/reservation-repository.port.js';
import type { RestaurantCatalogPort } from '#modules/reservations/domain/ports/restaurant-catalog.port.js';
import { Reservation } from '#modules/reservations/domain/reservation.js';
import { PartySize } from '#modules/reservations/domain/value-objects/party-size.js';
import { TimeSlot } from '#modules/reservations/domain/value-objects/time-slot.js';
import type { Clock } from '#shared/domain/clock.js';
import { InvalidCursorError } from '#shared/domain/page.errors.js';
import { encodeCursor } from '#shared/domain/page.js';
import { bookableRestaurant } from '#test/fixtures/bookable-restaurant.fixture.js';
import { ANA, CASA_XANTAR, exampleTable, SATURDAY_DINNER } from '#test/fixtures/casa-xantar.js';

import { ListMyReservationsUseCase } from './list-my-reservations.use-case.js';

const RESERVATION_ID = '01900000-0000-7000-8000-000000003000';
const NOW = Temporal.Instant.from('2026-12-01T10:00:00Z');
const FIRST_PAGE = { customerId: ANA.id, when: 'upcoming', limit: 20, cursor: null } as const;
const FROM_NOW = { when: 'upcoming', limit: 20, after: null } as const;

/** Temporal instants are not deep-equal by value, so a mock cannot match them as plain arguments. */
function asked(expected: {
  when: string;
  limit: number;
  after: { start: Temporal.Instant; id: string } | null;
}): ReturnType<typeof matches<CustomerReservationsPageQuery>> {
  return matches(
    (query: CustomerReservationsPageQuery) =>
      query.when === expected.when &&
      query.limit === expected.limit &&
      query.now.equals(NOW) &&
      (expected.after === null
        ? query.after === null
        : query.after?.id === expected.after.id && query.after.start.equals(expected.after.start)),
  );
}

const anasDinner = Reservation.restore({
  id: RESERVATION_ID,
  restaurantId: CASA_XANTAR.id,
  tableId: exampleTable('T1').id,
  customerId: ANA.id,
  partySize: PartySize.of(2),
  slot: TimeSlot.starting(Temporal.Instant.from(SATURDAY_DINNER.startsAt), 90),
  status: 'cancelled',
});

describe('list-my-reservations', { tags: ['acceptance'] }, () => {
  const reservations = mock<ReservationRepository>();
  const catalog = mock<RestaurantCatalogPort>();
  const clock = mock<Clock>();
  const useCase = new ListMyReservationsUseCase(reservations, catalog, clock);

  beforeEach(() => {
    [reservations, catalog, clock].forEach((port) => {
      mockReset(port);
    });
    clock.now.mockReturnValue(NOW);
    catalog.findBookableRestaurant.calledWith(CASA_XANTAR.id).mockResolvedValue(bookableRestaurant());
  });

  describe('given a customer with reservations', () => {
    beforeEach(() => {
      reservations.findPageByCustomer
        .calledWith(ANA.id, asked(FROM_NOW))
        .mockResolvedValue({ items: [anasDinner], next: null });
    });

    describe('when they ask for their reservations', () => {
      it('should answer theirs, with the restaurant, the local date and time and the table', async () => {
        const result = await useCase.execute(FIRST_PAGE);

        expect(result.reservations).toStrictEqual([
          {
            reservationId: RESERVATION_ID,
            restaurantId: CASA_XANTAR.id,
            restaurantName: CASA_XANTAR.name,
            date: SATURDAY_DINNER.date,
            time: SATURDAY_DINNER.time,
            partySize: 2,
            status: 'cancelled',
            tableCode: 'T1',
            zone: 'dining_room',
          },
        ]);
      });

      it('should answer no next cursor when that was the last page', async () => {
        const result = await useCase.execute(FIRST_PAGE);

        expect(result.nextCursor).toBeNull();
      });
    });

    describe('when they ask for the past ones', () => {
      it('should answer those', async () => {
        reservations.findPageByCustomer
          .calledWith(ANA.id, asked({ ...FROM_NOW, when: 'past' }))
          .mockResolvedValue({ items: [anasDinner], next: null });

        const result = await useCase.execute({ ...FIRST_PAGE, when: 'past' });

        expect(result.reservations.map(({ reservationId }) => reservationId)).toStrictEqual([RESERVATION_ID]);
      });
    });
  });

  describe('given a customer with more reservations than one page', () => {
    const next = { start: Temporal.Instant.from(SATURDAY_DINNER.startsAt), id: RESERVATION_ID };

    describe('when they ask for the first page', () => {
      it('should answer a cursor for the next one', async () => {
        reservations.findPageByCustomer
          .calledWith(ANA.id, asked({ ...FROM_NOW, limit: 1 }))
          .mockResolvedValue({ items: [anasDinner], next });

        const result = await useCase.execute({ ...FIRST_PAGE, limit: 1 });

        expect(result.nextCursor).toBe(encodeCursor(next));
      });
    });

    describe('when they ask for the next page with that cursor', () => {
      it('should answer the reservations after it', async () => {
        reservations.findPageByCustomer
          .calledWith(ANA.id, asked({ ...FROM_NOW, after: next }))
          .mockResolvedValue({ items: [anasDinner], next: null });

        const result = await useCase.execute({ ...FIRST_PAGE, cursor: encodeCursor(next) });

        expect(result.reservations).toHaveLength(1);
      });
    });

    describe('when they send a cursor that is not one', () => {
      it('should refuse it with pagination.invalid_cursor', async () => {
        await expect(useCase.execute({ ...FIRST_PAGE, cursor: 'not-a-cursor' })).rejects.toThrow(InvalidCursorError);
      });
    });
  });

  describe('given a customer with no reservations', () => {
    describe('when they ask for their reservations', () => {
      it('should answer an empty list', async () => {
        reservations.findPageByCustomer.mockResolvedValue({ items: [], next: null });

        const result = await useCase.execute(FIRST_PAGE);

        expect(result).toStrictEqual({ reservations: [], nextCursor: null });
      });
    });
  });
});
