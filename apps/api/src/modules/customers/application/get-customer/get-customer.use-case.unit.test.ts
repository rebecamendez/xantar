import { beforeEach, describe, expect, it } from 'vitest';
import { mock, mockReset } from 'vitest-mock-extended';

import type { Customer } from '#modules/customers/domain/customer.js';
import type { CustomerRepository } from '#modules/customers/domain/ports/customer-repository.port.js';
import { MISSING_ID } from '#test/builders/prisma/ids.js';
import { ANA } from '#test/fixtures/casa-xantar.js';

import { GetCustomerUseCase } from './get-customer.use-case.js';

const ana: Customer = { ...ANA, noShowCount: 2 };

describe('get-customer', { tags: ['acceptance'] }, () => {
  const customers = mock<CustomerRepository>();
  const useCase = new GetCustomerUseCase(customers);

  beforeEach(() => {
    mockReset(customers);
    customers.findById.calledWith(ANA.id).mockResolvedValue(ana);
    customers.findById.calledWith(MISSING_ID).mockResolvedValue(null);
  });

  describe('given Ana with two no-shows', () => {
    describe('when another module asks for her', () => {
      it('should return her name and no-show count, and no contact details', async () => {
        expect(await useCase.execute({ customerId: ANA.id })).toStrictEqual({
          id: ANA.id,
          name: 'Ana García',
          noShowCount: 2,
        });
      });
    });
  });

  describe('given no customer with the requested id', () => {
    describe('when another module asks for them', () => {
      it('should return null', async () => {
        expect(await useCase.execute({ customerId: MISSING_ID })).toBeNull();
      });
    });
  });
});
