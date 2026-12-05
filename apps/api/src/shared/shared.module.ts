import { Global, Module } from '@nestjs/common';

import { AppConfig } from './config/app-config.js';
import { Clock } from './domain/clock.js';
import { IdGenerator } from './domain/id-generator.js';
import { PrismaService } from './infrastructure/postgres/prisma.service.js';
import { SystemClock } from './infrastructure/system-clock.js';
import { UuidV7IdGenerator } from './infrastructure/uuid-v7-id-generator.js';

@Global()
@Module({
  providers: [
    { provide: AppConfig, useFactory: () => new AppConfig(process.env) },
    { provide: Clock, useClass: SystemClock },
    { provide: IdGenerator, useClass: UuidV7IdGenerator },
    PrismaService,
  ],
  exports: [AppConfig, Clock, IdGenerator, PrismaService],
})
export class SharedModule {}
