import { beforeEach, describe, expect, it } from 'vitest';
import { mock, mockReset } from 'vitest-mock-extended';

import type { RestaurantRepository } from '#modules/restaurants/domain/ports/restaurant-repository.port.js';
import type { Restaurant } from '#modules/restaurants/domain/restaurant.js';
import { TimeZone } from '#modules/restaurants/domain/value-objects/time-zone.js';
import { MISSING_ID } from '#test/builders/prisma/ids.js';
import { CASA_XANTAR, exampleTable, SATURDAY_DINNER_SHIFT } from '#test/fixtures/casa-xantar.js';

import { GetRestaurantUseCase } from './get-restaurant.use-case.js';

const casaXantar: Restaurant = {
  ...CASA_XANTAR,
  timeZone: TimeZone.of(CASA_XANTAR.timeZone),
  shifts: [SATURDAY_DINNER_SHIFT],
  tables: [exampleTable('T1')],
};

describe('get-restaurant', { tags: ['acceptance'] }, () => {
  const restaurants = mock<RestaurantRepository>();
  const useCase = new GetRestaurantUseCase(restaurants);

  beforeEach(() => {
    mockReset(restaurants);
    restaurants.findById.calledWith(CASA_XANTAR.id).mockResolvedValue(casaXantar);
    restaurants.findById.calledWith(MISSING_ID).mockResolvedValue(null);
  });

  describe('given Casa Xantar', () => {
    describe('when another module asks for it', () => {
      it('should return its settings, shifts and tables', async () => {
        const result = await useCase.execute({ restaurantId: CASA_XANTAR.id });

        expect(result).toStrictEqual({
          id: CASA_XANTAR.id,
          name: 'Casa Xantar',
          timeZone: 'Europe/Madrid',
          reservationDurationMinutes: 90,
          slotIntervalMinutes: 15,
          noShowThreshold: 3,
          shifts: [{ weekday: 6, opensAt: '20:30', closesAt: '23:30' }],
          tables: [{ id: exampleTable('T1').id, code: 'T1', capacity: 2, zone: 'dining_room' }],
        });
      });
    });
  });

  describe('given no restaurant with the requested id', () => {
    describe('when another module asks for it', () => {
      it('should return null', async () => {
        expect(await useCase.execute({ restaurantId: MISSING_ID })).toBeNull();
      });
    });
  });
});
