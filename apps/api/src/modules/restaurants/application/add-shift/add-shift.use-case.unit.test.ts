import { beforeEach, describe, expect, it } from 'vitest';
import { mock, mockReset } from 'vitest-mock-extended';

import type { RestaurantRepository } from '#modules/restaurants/domain/ports/restaurant-repository.port.js';
import {
  InvalidShiftHoursError,
  RestaurantNotFoundError,
  ShiftOverlapsError,
} from '#modules/restaurants/domain/restaurant.errors.js';
import type { Restaurant } from '#modules/restaurants/domain/restaurant.js';
import { TimeZone } from '#modules/restaurants/domain/value-objects/time-zone.js';
import type { IdGenerator } from '#shared/domain/id-generator.js';
import { MISSING_ID } from '#test/builders/prisma/ids.js';
import { CASA_XANTAR, DINNER_SHIFT, LUNCH_SHIFT } from '#test/fixtures/casa-xantar.js';

import type { AddShiftCommand } from './add-shift.command.js';
import { AddShiftUseCase } from './add-shift.use-case.js';

const NEW_SHIFT_ID = '01900000-0000-7000-8000-000000001999';

const casaWithLunchOnTuesday: Restaurant = {
  ...CASA_XANTAR,
  timeZone: TimeZone.of(CASA_XANTAR.timeZone),
  shifts: [{ id: '01900000-0000-7000-8000-000000001000', weekday: 2, ...LUNCH_SHIFT }],
  tables: [],
};

const dinnerOnTuesday: AddShiftCommand = { restaurantId: CASA_XANTAR.id, weekday: 2, ...DINNER_SHIFT };

describe('add-shift', { tags: ['acceptance'] }, () => {
  const restaurants = mock<RestaurantRepository>();
  const ids = mock<IdGenerator>();
  const useCase = new AddShiftUseCase(restaurants, ids);

  beforeEach(() => {
    [restaurants, ids].forEach((port) => {
      mockReset(port);
    });
    ids.next.mockReturnValue(NEW_SHIFT_ID);
    restaurants.findById.calledWith(CASA_XANTAR.id).mockResolvedValue(casaWithLunchOnTuesday);
    restaurants.findById.calledWith(MISSING_ID).mockResolvedValue(null);
  });

  describe('given a restaurant with a lunch shift on Tuesday', () => {
    describe('when a dinner shift is added the same day', () => {
      it('should save it and answer with it', async () => {
        const result = await useCase.execute(dinnerOnTuesday);

        expect(result).toStrictEqual({ id: NEW_SHIFT_ID, weekday: 2, ...DINNER_SHIFT });
        expect(restaurants.addShift.mock.calls).toStrictEqual([[CASA_XANTAR.id, result]]);
      });
    });

    describe('when a shift that overlaps lunch is added', () => {
      it('should refuse it and save nothing', async () => {
        const overlapping = { ...dinnerOnTuesday, opensAt: '15:00', closesAt: '18:00' };

        await expect(useCase.execute(overlapping)).rejects.toThrow(ShiftOverlapsError);
        expect(restaurants.addShift.mock.calls).toHaveLength(0);
      });
    });

    describe('when a shift that closes before it opens is added', () => {
      it('should refuse it and save nothing', async () => {
        const acrossMidnight = { ...dinnerOnTuesday, opensAt: '22:00', closesAt: '01:00' };

        await expect(useCase.execute(acrossMidnight)).rejects.toThrow(InvalidShiftHoursError);
        expect(restaurants.addShift.mock.calls).toHaveLength(0);
      });
    });
  });

  describe('given no restaurant with the requested id', () => {
    describe('when a shift is added', () => {
      it('should say the restaurant does not exist', async () => {
        await expect(useCase.execute({ ...dinnerOnTuesday, restaurantId: MISSING_ID })).rejects.toThrow(
          RestaurantNotFoundError,
        );
      });
    });
  });
});
