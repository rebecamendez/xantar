import { beforeEach, describe, expect, it } from 'vitest';
import { mock, mockReset } from 'vitest-mock-extended';

import type { CustomerRepository } from '#modules/customers/domain/ports/customer-repository.port.js';
import { MISSING_ID } from '#test/builders/prisma/ids.js';
import { ANA } from '#test/fixtures/casa-xantar.js';

import { AddNoShowToHistoryUseCase } from './add-no-show-to-history.use-case.js';

describe('add-no-show-to-history', { tags: ['acceptance'] }, () => {
  const customers = mock<CustomerRepository>();
  const useCase = new AddNoShowToHistoryUseCase(customers);

  beforeEach(() => {
    mockReset(customers);
    customers.incrementNoShowCount.calledWith(ANA.id).mockResolvedValue(3);
    customers.incrementNoShowCount.calledWith(MISSING_ID).mockResolvedValue(null);
  });

  describe('given a customer with two no-shows', () => {
    describe('when another module records a no-show', () => {
      it('should return the new count', async () => {
        expect(await useCase.execute({ customerId: ANA.id })).toStrictEqual({ noShowCount: 3 });
      });
    });
  });

  describe('given no customer with the requested id', () => {
    describe('when another module records a no-show', () => {
      it('should return null', async () => {
        expect(await useCase.execute({ customerId: MISSING_ID })).toBeNull();
      });
    });
  });
});
