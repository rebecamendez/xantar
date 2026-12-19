import { beforeEach, describe, expect, it } from 'vitest';
import { mock, mockReset } from 'vitest-mock-extended';

import type { RestaurantRepository } from '#modules/restaurants/domain/ports/restaurant-repository.port.js';
import type { TableUsagePort } from '#modules/restaurants/domain/ports/table-usage.port.js';
import {
  RestaurantNotFoundError,
  TableCodeTakenError,
  TableNotFoundError,
  TableTooSmallError,
} from '#modules/restaurants/domain/restaurant.errors.js';
import type { Restaurant } from '#modules/restaurants/domain/restaurant.js';
import { TimeZone } from '#modules/restaurants/domain/value-objects/time-zone.js';
import { MISSING_ID } from '#test/builders/prisma/ids.js';
import { CASA_XANTAR, exampleTable } from '#test/fixtures/casa-xantar.js';

import type { UpdateTableCommand } from './update-table.command.js';
import { UpdateTableUseCase } from './update-table.use-case.js';

const t2 = exampleTable('T2');
const t3 = exampleTable('T3');

const casa: Restaurant = {
  ...CASA_XANTAR,
  timeZone: TimeZone.of(CASA_XANTAR.timeZone),
  shifts: [],
  tables: [t2, t3],
};

const t3AsBarTable: UpdateTableCommand = {
  restaurantId: CASA_XANTAR.id,
  tableId: t3.id,
  code: 'B9',
  capacity: t3.capacity,
  zone: 'bar',
};

describe('update-table', { tags: ['acceptance'] }, () => {
  const restaurants = mock<RestaurantRepository>();
  const tableUsage = mock<TableUsagePort>();
  const useCase = new UpdateTableUseCase(restaurants, tableUsage);

  beforeEach(() => {
    [restaurants, tableUsage].forEach((port) => {
      mockReset(port);
    });
    restaurants.findById.calledWith(CASA_XANTAR.id).mockResolvedValue(casa);
    restaurants.findById.calledWith(MISSING_ID).mockResolvedValue(null);
    tableUsage.findUpcomingUsage.mockResolvedValue({ reservations: 0, largestPartySize: 0 });
  });

  describe('given a restaurant with tables T2 and T3', () => {
    describe('when T3 gets a new code and zone', () => {
      it('should save it and answer with it', async () => {
        const result = await useCase.execute(t3AsBarTable);

        expect(result).toStrictEqual({ id: t3.id, code: 'B9', capacity: t3.capacity, zone: 'bar' });
        expect(restaurants.updateTable.mock.calls).toStrictEqual([[CASA_XANTAR.id, result]]);
      });
    });

    describe('when T3 takes the code of T2', () => {
      it('should refuse it and save nothing', async () => {
        await expect(useCase.execute({ ...t3AsBarTable, code: 'T2' })).rejects.toThrow(TableCodeTakenError);
        expect(restaurants.updateTable.mock.calls).toHaveLength(0);
      });
    });

    describe('when T3 is made bigger', () => {
      it('should save it without asking about reservations', async () => {
        await useCase.execute({ ...t3AsBarTable, capacity: t3.capacity + 2 });

        expect(tableUsage.findUpcomingUsage.mock.calls).toHaveLength(0);
        expect(restaurants.updateTable.mock.calls).toHaveLength(1);
      });
    });
  });

  describe('given T3 has a reservation for 4 to come', () => {
    beforeEach(() => {
      tableUsage.findUpcomingUsage.mockResolvedValue({ reservations: 1, largestPartySize: t3.capacity });
    });

    describe('when its capacity is cut below that party', () => {
      it('should refuse it and save nothing', async () => {
        await expect(useCase.execute({ ...t3AsBarTable, capacity: t3.capacity - 1 })).rejects.toThrow(
          TableTooSmallError,
        );
        expect(restaurants.updateTable.mock.calls).toHaveLength(0);
      });
    });

    describe('when only its zone changes', () => {
      it('should save it', async () => {
        await useCase.execute(t3AsBarTable);

        expect(restaurants.updateTable.mock.calls).toHaveLength(1);
      });
    });
  });

  describe('given a table that is not in the restaurant', () => {
    describe('when it is updated', () => {
      it('should say the table does not exist', async () => {
        await expect(useCase.execute({ ...t3AsBarTable, tableId: MISSING_ID })).rejects.toThrow(TableNotFoundError);
      });
    });
  });

  describe('given no restaurant with the requested id', () => {
    describe('when a table is updated', () => {
      it('should say the restaurant does not exist', async () => {
        await expect(useCase.execute({ ...t3AsBarTable, restaurantId: MISSING_ID })).rejects.toThrow(
          RestaurantNotFoundError,
        );
      });
    });
  });
});
