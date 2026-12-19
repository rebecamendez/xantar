import { beforeEach, describe, expect, it } from 'vitest';
import { mock, mockReset } from 'vitest-mock-extended';

import type { RestaurantRepository } from '#modules/restaurants/domain/ports/restaurant-repository.port.js';
import { RestaurantNotFoundError, TableCodeTakenError } from '#modules/restaurants/domain/restaurant.errors.js';
import type { Restaurant } from '#modules/restaurants/domain/restaurant.js';
import { TimeZone } from '#modules/restaurants/domain/value-objects/time-zone.js';
import type { IdGenerator } from '#shared/domain/id-generator.js';
import { MISSING_ID } from '#test/builders/prisma/ids.js';
import { CASA_XANTAR, exampleTable } from '#test/fixtures/casa-xantar.js';

import type { AddTableCommand } from './add-table.command.js';
import { AddTableUseCase } from './add-table.use-case.js';

const NEW_TABLE_ID = '01900000-0000-7000-8000-000000002999';

const casaWithT1: Restaurant = {
  ...CASA_XANTAR,
  timeZone: TimeZone.of(CASA_XANTAR.timeZone),
  shifts: [],
  tables: [exampleTable('T1')],
};

const terraceTable: AddTableCommand = { restaurantId: CASA_XANTAR.id, code: 'P9', capacity: 4, zone: 'terrace' };

describe('add-table', { tags: ['acceptance'] }, () => {
  const restaurants = mock<RestaurantRepository>();
  const ids = mock<IdGenerator>();
  const useCase = new AddTableUseCase(restaurants, ids);

  beforeEach(() => {
    [restaurants, ids].forEach((port) => {
      mockReset(port);
    });
    ids.next.mockReturnValue(NEW_TABLE_ID);
    restaurants.findById.calledWith(CASA_XANTAR.id).mockResolvedValue(casaWithT1);
    restaurants.findById.calledWith(MISSING_ID).mockResolvedValue(null);
  });

  describe('given a restaurant with the table T1', () => {
    describe('when a table with a new code is added', () => {
      it('should save it and answer with it', async () => {
        const result = await useCase.execute(terraceTable);

        expect(result).toStrictEqual({ id: NEW_TABLE_ID, code: 'P9', capacity: 4, zone: 'terrace' });
        expect(restaurants.addTable.mock.calls).toStrictEqual([[CASA_XANTAR.id, result]]);
      });
    });

    describe('when a table with the code T1 is added', () => {
      it('should refuse it and save nothing', async () => {
        await expect(useCase.execute({ ...terraceTable, code: 'T1' })).rejects.toThrow(TableCodeTakenError);
        expect(restaurants.addTable.mock.calls).toHaveLength(0);
      });
    });
  });

  describe('given no restaurant with the requested id', () => {
    describe('when a table is added', () => {
      it('should say the restaurant does not exist', async () => {
        await expect(useCase.execute({ ...terraceTable, restaurantId: MISSING_ID })).rejects.toThrow(
          RestaurantNotFoundError,
        );
      });
    });
  });
});
