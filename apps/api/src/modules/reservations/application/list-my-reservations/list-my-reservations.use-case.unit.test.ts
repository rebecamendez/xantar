import { beforeEach, describe, expect, it } from 'vitest';
import { mock, mockReset } from 'vitest-mock-extended';

import type { ReservationRepository } from '#modules/reservations/domain/ports/reservation-repository.port.js';
import type { RestaurantCatalogPort } from '#modules/reservations/domain/ports/restaurant-catalog.port.js';
import { Reservation } from '#modules/reservations/domain/reservation.js';
import { PartySize } from '#modules/reservations/domain/value-objects/party-size.js';
import { TimeSlot } from '#modules/reservations/domain/value-objects/time-slot.js';
import { bookableRestaurant } from '#test/fixtures/bookable-restaurant.fixture.js';
import { ANA, CASA_XANTAR, exampleTable, SATURDAY_DINNER } from '#test/fixtures/casa-xantar.js';

import { ListMyReservationsUseCase } from './list-my-reservations.use-case.js';

const RESERVATION_ID = '01900000-0000-7000-8000-000000003000';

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
  const useCase = new ListMyReservationsUseCase(reservations, catalog);

  beforeEach(() => {
    [reservations, catalog].forEach((port) => {
      mockReset(port);
    });
    catalog.findBookableRestaurant.calledWith(CASA_XANTAR.id).mockResolvedValue(bookableRestaurant());
  });

  describe('given a customer with reservations', () => {
    beforeEach(() => {
      reservations.findByCustomer.calledWith(ANA.id).mockResolvedValue([anasDinner]);
    });

    describe('when they ask for their reservations', () => {
      it('should answer theirs, with the restaurant, the local date and time and the table', async () => {
        const result = await useCase.execute({ customerId: ANA.id });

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
    });
  });

  describe('given a customer with no reservations', () => {
    describe('when they ask for their reservations', () => {
      it('should answer an empty list', async () => {
        reservations.findByCustomer.calledWith(ANA.id).mockResolvedValue([]);

        const result = await useCase.execute({ customerId: ANA.id });

        expect(result.reservations).toStrictEqual([]);
      });
    });
  });
});
