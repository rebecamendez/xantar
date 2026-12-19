import { beforeEach, describe, expect, it } from 'vitest';
import { mock, mockReset } from 'vitest-mock-extended';

import type { RestaurantRepository } from '#modules/restaurants/domain/ports/restaurant-repository.port.js';
import type { TableUsagePort } from '#modules/restaurants/domain/ports/table-usage.port.js';
import {
  RestaurantNotFoundError,
  TableInUseError,
  TableNotFoundError,
} from '#modules/restaurants/domain/restaurant.errors.js';
import type { Restaurant } from '#modules/restaurants/domain/restaurant.js';
import { TimeZone } from '#modules/restaurants/domain/value-objects/time-zone.js';
import { MISSING_ID } from '#test/builders/prisma/ids.js';
import { CASA_XANTAR, exampleTable } from '#test/fixtures/casa-xantar.js';

import { RemoveTableUseCase } from './remove-table.use-case.js';

const t1 = exampleTable('T1');

const casa: Restaurant = {
  ...CASA_XANTAR,
  timeZone: TimeZone.of(CASA_XANTAR.timeZone),
  shifts: [],
  tables: [t1],
};

describe('remove-table', { tags: ['acceptance'] }, () => {
  const restaurants = mock<RestaurantRepository>();
  const tableUsage = mock<TableUsagePort>();
  const useCase = new RemoveTableUseCase(restaurants, tableUsage);

  beforeEach(() => {
    [restaurants, tableUsage].forEach((port) => {
      mockReset(port);
    });
    restaurants.findById.calledWith(CASA_XANTAR.id).mockResolvedValue(casa);
    restaurants.findById.calledWith(MISSING_ID).mockResolvedValue(null);
    tableUsage.findUpcomingUsage.mockResolvedValue({ reservations: 0, largestPartySize: 0 });
  });

  describe('given a table with no reservations to come', () => {
    describe('when it is removed', () => {
      it('should remove it and answer with its id', async () => {
        const result = await useCase.execute({ restaurantId: CASA_XANTAR.id, tableId: t1.id });

        expect(result).toStrictEqual({ id: t1.id });
        expect(restaurants.removeTable.mock.calls).toStrictEqual([[CASA_XANTAR.id, t1.id]]);
      });
    });
  });

  describe('given a table with a reservation to come', () => {
    describe('when it is removed', () => {
      it('should refuse it and remove nothing', async () => {
        tableUsage.findUpcomingUsage.mockResolvedValue({ reservations: 1, largestPartySize: 2 });

        await expect(useCase.execute({ restaurantId: CASA_XANTAR.id, tableId: t1.id })).rejects.toThrow(
          TableInUseError,
        );
        expect(restaurants.removeTable.mock.calls).toHaveLength(0);
      });
    });
  });

  describe('given a table that is not in the restaurant', () => {
    describe('when it is removed', () => {
      it('should say the table does not exist', async () => {
        await expect(useCase.execute({ restaurantId: CASA_XANTAR.id, tableId: MISSING_ID })).rejects.toThrow(
          TableNotFoundError,
        );
      });
    });
  });

  describe('given no restaurant with the requested id', () => {
    describe('when a table is removed', () => {
      it('should say the restaurant does not exist', async () => {
        await expect(useCase.execute({ restaurantId: MISSING_ID, tableId: t1.id })).rejects.toThrow(
          RestaurantNotFoundError,
        );
      });
    });
  });
});
