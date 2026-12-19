import { Global, Module } from '@nestjs/common';

import { AppConfig } from './config/app-config.js';
import { Clock } from './domain/clock.js';
import { DebugLogger } from './domain/debug-logger.js';
import { IdGenerator } from './domain/id-generator.js';
import { UnitOfWork } from './domain/unit-of-work.js';
import { createLogDestination, LOG_DESTINATION } from './infrastructure/logging/log-destination.js';
import { NestLoggerAdapter } from './infrastructure/logging/nest-logger.adapter.js';
import { TypedLogger } from './infrastructure/logging/typed-logger.js';
import { PrismaService } from './infrastructure/postgres/prisma.service.js';
import { PrismaUnitOfWork } from './infrastructure/postgres/prisma-unit-of-work.js';
import { SystemClock } from './infrastructure/system-clock.js';
import { UuidV7IdGenerator } from './infrastructure/uuid-v7-id-generator.js';

@Global()
@Module({
  providers: [
    { provide: AppConfig, useFactory: () => new AppConfig(process.env) },
    { provide: Clock, useClass: SystemClock },
    { provide: IdGenerator, useClass: UuidV7IdGenerator },
    { provide: LOG_DESTINATION, inject: [AppConfig], useFactory: createLogDestination },
    TypedLogger,
    { provide: DebugLogger, useExisting: TypedLogger },
    NestLoggerAdapter,
    PrismaService,
    { provide: UnitOfWork, useClass: PrismaUnitOfWork },
  ],
  exports: [AppConfig, Clock, DebugLogger, IdGenerator, TypedLogger, NestLoggerAdapter, PrismaService, UnitOfWork],
})
export class SharedModule {}
