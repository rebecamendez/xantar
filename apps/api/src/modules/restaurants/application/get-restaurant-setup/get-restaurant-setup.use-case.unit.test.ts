import { beforeEach, describe, expect, it } from 'vitest';
import { mock, mockReset } from 'vitest-mock-extended';

import type { RestaurantRepository } from '#modules/restaurants/domain/ports/restaurant-repository.port.js';
import { RestaurantNotFoundError } from '#modules/restaurants/domain/restaurant.errors.js';
import type { Restaurant } from '#modules/restaurants/domain/restaurant.js';
import { TimeZone } from '#modules/restaurants/domain/value-objects/time-zone.js';
import { MISSING_ID } from '#test/builders/prisma/ids.js';
import { CASA_XANTAR, LUNCH_SHIFT } from '#test/fixtures/casa-xantar.js';

import { GetRestaurantSetupUseCase } from './get-restaurant-setup.use-case.js';

const SHIFT_ID = '01900000-0000-7000-8000-000000001000';
const TABLE_ID = '01900000-0000-7000-8000-000000002000';

const casa: Restaurant = {
  ...CASA_XANTAR,
  timeZone: TimeZone.of(CASA_XANTAR.timeZone),
  shifts: [{ id: SHIFT_ID, weekday: 2, ...LUNCH_SHIFT }],
  tables: [{ id: TABLE_ID, code: 'T1', capacity: 4, zone: 'terrace' }],
};

describe('get-restaurant-setup', { tags: ['acceptance'] }, () => {
  const restaurants = mock<RestaurantRepository>();
  const useCase = new GetRestaurantSetupUseCase(restaurants);

  beforeEach(() => {
    mockReset(restaurants);
    restaurants.findById.calledWith(CASA_XANTAR.id).mockResolvedValue(casa);
    restaurants.findById.calledWith(MISSING_ID).mockResolvedValue(null);
  });

  describe('given a restaurant with a shift and a table', () => {
    describe('when its setup is read', () => {
      it('should answer with the shifts and the tables, each with its id', async () => {
        const result = await useCase.execute({ restaurantId: CASA_XANTAR.id });

        expect(result).toStrictEqual({
          id: CASA_XANTAR.id,
          name: CASA_XANTAR.name,
          timeZone: CASA_XANTAR.timeZone,
          shifts: [{ id: SHIFT_ID, weekday: 2, ...LUNCH_SHIFT }],
          tables: [{ id: TABLE_ID, code: 'T1', capacity: 4, zone: 'terrace' }],
        });
      });
    });
  });

  describe('given a restaurant that does not exist', () => {
    describe('when its setup is read', () => {
      it('should refuse it as not found', async () => {
        await expect(useCase.execute({ restaurantId: MISSING_ID })).rejects.toThrow(RestaurantNotFoundError);
      });
    });
  });
});
