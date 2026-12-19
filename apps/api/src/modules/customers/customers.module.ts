import { Module } from '@nestjs/common';

import { AddNoShowToHistoryUseCase } from './application/add-no-show-to-history/add-no-show-to-history.use-case.js';
import { GetCustomerUseCase } from './application/get-customer/get-customer.use-case.js';
import { CustomerRepository } from './domain/ports/customer-repository.port.js';
import { PrismaCustomerRepository } from './infrastructure/postgres/prisma-customer.repository.js';

@Module({
  providers: [
    GetCustomerUseCase,
    AddNoShowToHistoryUseCase,
    { provide: CustomerRepository, useClass: PrismaCustomerRepository },
  ],
  exports: [GetCustomerUseCase, AddNoShowToHistoryUseCase],
})
export class CustomersModule {}
