import { beforeEach, describe, expect, it } from 'vitest';
import { mock, mockReset } from 'vitest-mock-extended';

import type { RestaurantRepository } from '#modules/restaurants/domain/ports/restaurant-repository.port.js';
import { ShiftNotFoundError } from '#modules/restaurants/domain/restaurant.errors.js';
import { CASA_XANTAR, SATURDAY_DINNER_SHIFT } from '#test/fixtures/casa-xantar.js';

import { RemoveShiftUseCase } from './remove-shift.use-case.js';

const OTHER_SHIFT_ID = '01900000-0000-7000-8000-000000001998';

describe('remove-shift', { tags: ['acceptance'] }, () => {
  const restaurants = mock<RestaurantRepository>();
  const useCase = new RemoveShiftUseCase(restaurants);

  beforeEach(() => {
    mockReset(restaurants);
    restaurants.removeShift.calledWith(CASA_XANTAR.id, SATURDAY_DINNER_SHIFT.id).mockResolvedValue(true);
    restaurants.removeShift.calledWith(CASA_XANTAR.id, OTHER_SHIFT_ID).mockResolvedValue(false);
  });

  describe('given a shift of the restaurant', () => {
    describe('when it is removed', () => {
      it('should answer with its id', async () => {
        const result = await useCase.execute({ restaurantId: CASA_XANTAR.id, shiftId: SATURDAY_DINNER_SHIFT.id });

        expect(result).toStrictEqual({ id: SATURDAY_DINNER_SHIFT.id });
      });
    });
  });

  describe('given a shift that is not in the restaurant', () => {
    describe('when it is removed', () => {
      it('should say the shift does not exist', async () => {
        await expect(useCase.execute({ restaurantId: CASA_XANTAR.id, shiftId: OTHER_SHIFT_ID })).rejects.toThrow(
          ShiftNotFoundError,
        );
      });
    });
  });
});
