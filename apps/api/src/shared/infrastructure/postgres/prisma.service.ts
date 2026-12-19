import { AsyncLocalStorage } from 'node:async_hooks';

import { Injectable, type OnModuleDestroy } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';

import { AppConfig } from '#shared/config/app-config.js';

import { type Prisma, PrismaClient } from './generated/client.js';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleDestroy {
  private readonly transaction = new AsyncLocalStorage<Prisma.TransactionClient>();
  // Prisma's constructor returns a proxy with the models: a getter can run on the bare instance, which has none.
  private readonly self: Prisma.TransactionClient = this;

  constructor(config: AppConfig) {
    super({ adapter: new PrismaPg({ connectionString: config.databaseUrl }) });
  }

  /** The open transaction, or this client when there is none. */
  public get client(): Prisma.TransactionClient {
    return this.transaction.getStore() ?? this.self;
  }

  /** Writes made through `client` while `work` runs are one transaction. A nested call joins it. */
  public runInTransaction<T>(work: () => Promise<T>): Promise<T> {
    if (this.transaction.getStore()) return work();
    return this.$transaction((transaction) => this.transaction.run(transaction, work));
  }

  public async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
