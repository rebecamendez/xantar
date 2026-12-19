import { beforeEach, describe, expect, it } from 'vitest';
import { mock, mockReset } from 'vitest-mock-extended';

import type { CustomerContactsPort } from '#modules/reservations/domain/ports/customer-contacts.port.js';
import type { ReservationRepository } from '#modules/reservations/domain/ports/reservation-repository.port.js';
import type { RestaurantCatalogPort } from '#modules/reservations/domain/ports/restaurant-catalog.port.js';
import {
  InvalidReservationTimeError,
  RestaurantNotFoundError,
} from '#modules/reservations/domain/reservation.errors.js';
import { Reservation } from '#modules/reservations/domain/reservation.js';
import { PartySize } from '#modules/reservations/domain/value-objects/party-size.js';
import { TimeSlot } from '#modules/reservations/domain/value-objects/time-slot.js';
import { MISSING_ID } from '#test/builders/prisma/ids.js';
import { bookableRestaurant } from '#test/fixtures/bookable-restaurant.fixture.js';
import { ANA, CASA_XANTAR, exampleTable, SATURDAY_DINNER } from '#test/fixtures/casa-xantar.js';

import { ListDayReservationsUseCase } from './list-day-reservations.use-case.js';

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

describe('list-day-reservations', { tags: ['acceptance'] }, () => {
  const reservations = mock<ReservationRepository>();
  const catalog = mock<RestaurantCatalogPort>();
  const contacts = mock<CustomerContactsPort>();
  const useCase = new ListDayReservationsUseCase(reservations, catalog, contacts);

  beforeEach(() => {
    [reservations, catalog, contacts].forEach((port) => {
      mockReset(port);
    });
    catalog.findBookableRestaurant.calledWith(CASA_XANTAR.id).mockResolvedValue(bookableRestaurant());
    contacts.findContacts.mockResolvedValue([{ id: ANA.id, name: ANA.name, phone: ANA.phone, noShowCount: 2 }]);
  });

  describe('given a reservation on a day of the restaurant', () => {
    beforeEach(() => {
      reservations.findStartingBetween.mockResolvedValue([anasDinner]);
    });

    describe('when staff list that day', () => {
      it('should answer it with who booked, the local time and the table', async () => {
        const result = await useCase.execute({ restaurantId: CASA_XANTAR.id, date: SATURDAY_DINNER.date });

        expect(result).toStrictEqual({
          date: SATURDAY_DINNER.date,
          noShowThreshold: bookableRestaurant().noShowThreshold,
          reservations: [
            {
              reservationId: RESERVATION_ID,
              time: SATURDAY_DINNER.time,
              partySize: 2,
              status: 'confirmed',
              tableCode: 'T1',
              zone: 'dining_room',
              customerName: ANA.name,
              customerPhone: ANA.phone,
              customerNoShowCount: 2,
            },
          ],
        });
      });

      it('should look for the day in the restaurant time zone, not in UTC', async () => {
        await useCase.execute({ restaurantId: CASA_XANTAR.id, date: SATURDAY_DINNER.date });

        // Madrid is on UTC+1 in December: its day starts at 23:00Z the day before and lasts 24 hours.
        expect(
          reservations.findStartingBetween.mock.calls.map(([, from, to]) => [from.toString(), to.toString()]),
        ).toStrictEqual([['2026-12-11T23:00:00Z', '2026-12-12T23:00:00Z']]);
      });
    });
  });

  describe('given a day with no reservations', () => {
    describe('when staff list it', () => {
      it('should answer an empty list, and not ask for contacts twice', async () => {
        reservations.findStartingBetween.mockResolvedValue([]);
        contacts.findContacts.mockResolvedValue([]);

        const result = await useCase.execute({ restaurantId: CASA_XANTAR.id, date: SATURDAY_DINNER.date });

        expect(result.reservations).toStrictEqual([]);
        expect(contacts.findContacts.mock.calls).toHaveLength(1);
      });
    });
  });

  describe('given a restaurant that does not exist', () => {
    describe('when staff list a day', () => {
      it('should say the restaurant is not found', async () => {
        await expect(useCase.execute({ restaurantId: MISSING_ID, date: SATURDAY_DINNER.date })).rejects.toThrow(
          RestaurantNotFoundError,
        );
      });
    });
  });

  describe('given a date that is not on the calendar', () => {
    describe('when staff list it', () => {
      it('should refuse it', async () => {
        await expect(useCase.execute({ restaurantId: CASA_XANTAR.id, date: '2026-02-31' })).rejects.toThrow(
          InvalidReservationTimeError,
        );
      });
    });
  });
});
