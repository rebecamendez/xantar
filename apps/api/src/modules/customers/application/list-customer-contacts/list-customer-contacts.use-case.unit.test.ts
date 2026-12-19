import { beforeEach, describe, expect, it } from 'vitest';
import { mock, mockReset } from 'vitest-mock-extended';

import type { CustomerRepository } from '#modules/customers/domain/ports/customer-repository.port.js';
import { ANA, XOAN } from '#test/fixtures/casa-xantar.js';

import { ListCustomerContactsUseCase } from './list-customer-contacts.use-case.js';

describe('list-customer-contacts', { tags: ['acceptance'] }, () => {
  const customers = mock<CustomerRepository>();
  const useCase = new ListCustomerContactsUseCase(customers);

  beforeEach(() => {
    mockReset(customers);
  });

  describe('given Ana with two no-shows and Xoán', () => {
    describe('when another module asks for both', () => {
      it('should return their name, phone and no-show count, and no email', async () => {
        customers.findByIds.mockResolvedValue([
          { ...ANA, noShowCount: 2 },
          { ...XOAN, noShowCount: 0 },
        ]);

        expect(await useCase.execute({ customerIds: [ANA.id, XOAN.id] })).toStrictEqual({
          customers: [
            { id: ANA.id, name: ANA.name, phone: ANA.phone, noShowCount: 2 },
            { id: XOAN.id, name: XOAN.name, phone: XOAN.phone, noShowCount: 0 },
          ],
        });
      });
    });
  });

  describe('given an id with no customer', () => {
    describe('when another module asks for it', () => {
      it('should leave it out', async () => {
        customers.findByIds.mockResolvedValue([]);

        expect(await useCase.execute({ customerIds: [ANA.id] })).toStrictEqual({ customers: [] });
      });
    });
  });
});
