import { Module } from '@nestjs/common';

import { GetCustomerUseCase } from './application/get-customer/get-customer.use-case.js';
import { RecordNoShowUseCase } from './application/record-no-show/record-no-show.use-case.js';
import { CustomerRepository } from './domain/ports/customer-repository.port.js';
import { PrismaCustomerRepository } from './infrastructure/postgres/prisma-customer.repository.js';

@Module({
  providers: [
    GetCustomerUseCase,
    RecordNoShowUseCase,
    { provide: CustomerRepository, useClass: PrismaCustomerRepository },
  ],
  exports: [GetCustomerUseCase, RecordNoShowUseCase],
})
export class CustomersModule {}
