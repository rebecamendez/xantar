import 'reflect-metadata';

import { NestFactory } from '@nestjs/core';

import { AppModule } from './app.module.js';
import { setupApiDocs } from './interfaces/http/openapi/openapi.js';
import { AppConfig } from './shared/config/app-config.js';
import { NestLoggerAdapter } from './shared/infrastructure/logging/nest-logger.adapter.js';
import { TypedLogger } from './shared/infrastructure/logging/typed-logger.js';

const app = await NestFactory.create(AppModule, { bufferLogs: true });
app.useLogger(app.get(NestLoggerAdapter));
app.enableShutdownHooks();
setupApiDocs(app);

const config = app.get(AppConfig);
await app.listen(config.port);
app.get(TypedLogger).info('API started', { 'server.port': config.port });
