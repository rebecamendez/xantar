import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, type OpenAPIObject, SwaggerModule } from '@nestjs/swagger';

import { AppConfig } from '../../../shared/config/app-config.js';

export function createOpenApiDocument(app: INestApplication): OpenAPIObject {
  const { port } = app.get(AppConfig);
  const config = new DocumentBuilder()
    .setTitle('Xantar API')
    .setDescription('Restaurant reservations. Errors are application/problem+json (RFC 9457).')
    .setVersion('0.1.0')
    .addServer(`http://localhost:${port.toString()}`, 'local')
    .addBearerAuth({ type: 'http', scheme: 'bearer', description: 'A user JWT or a service account API key.' })
    .build();

  return SwaggerModule.createDocument(app, config);
}

export function setupApiDocs(app: INestApplication): void {
  if (!app.get(AppConfig).apiDocsEnabled) return;
  SwaggerModule.setup('docs', app, createOpenApiDocument(app));
}
