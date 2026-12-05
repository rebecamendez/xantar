/** Writes openapi.yaml with sorted keys, so it only changes when the API does. CI fails if it is stale. */
import 'reflect-metadata';

import { writeFileSync } from 'node:fs';

import { NestFactory } from '@nestjs/core';
import { stringify } from 'yaml';

// Building the document needs the app, not its infrastructure: placeholders keep config validation happy.
process.env['DATABASE_URL'] ??= 'postgresql://openapi:openapi@localhost:5432/openapi';
process.env['JWT_SECRET'] ??= 'openapi-export-placeholder-secret-not-used';

const { AppModule } = await import('./app.module.js');
const { createOpenApiDocument } = await import('./interfaces/http/openapi/openapi.js');

const app = await NestFactory.create(AppModule, { logger: false });
const document = createOpenApiDocument(app);
await app.close();

const target = new URL('../openapi.yaml', import.meta.url);
// No YAML anchors: every schema reads on its own in a diff. YAML 1.1 quotes strings such as 2030-06-15,
// which 1.1 parsers (Bruno, Postman) would otherwise read as dates.
writeFileSync(target, stringify(document, { sortMapEntries: true, aliasDuplicateObjects: false, version: '1.1' }));
