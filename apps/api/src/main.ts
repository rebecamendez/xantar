import 'reflect-metadata';

import { NestFactory } from '@nestjs/core';

import { AppModule } from './app.module.js';
import { setupApiDocs } from './interfaces/http/openapi/openapi.js';
import { AppConfig } from './shared/config/app-config.js';

const app = await NestFactory.create(AppModule);
app.enableShutdownHooks();
setupApiDocs(app);

const config = app.get(AppConfig);
await app.listen(config.port);
