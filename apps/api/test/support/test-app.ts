import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { AppModule } from '../../src/app.module.js';
import { setupApiDocs } from '../../src/interfaces/http/openapi/openapi.js';
import { Clock } from '../../src/shared/domain/clock.js';
import { LOG_DESTINATION } from '../../src/shared/infrastructure/logging/log-destination.js';
import { CASA_XANTAR } from '../fixtures/casa-xantar.js';
import { newServiceAccountKey, TEST_JWT } from './credentials.js';
import { TestLogs } from './logs.js';

export interface TestApp {
  app: INestApplication;
  baseUrl: string;
  /** A working service account API key: `Authorization: Bearer <key>`. */
  serviceAccountKey: string;
  logs: TestLogs;
}

export interface TestAppOptions {
  readonly databaseUrl: string;
  readonly port?: number;
  /** Freezes the app's clock, so dates in tests never expire. */
  readonly now?: string;
  /** As API_DOCS_ENABLED=true. Off by default, like a deployed app. */
  readonly apiDocsEnabled?: boolean;
}

/** The real app, in-process on a random port. Tests call it over HTTP, like any client. */
export async function startTestApp(options: TestAppOptions): Promise<TestApp> {
  const serviceAccount = newServiceAccountKey();
  process.env['PORT'] = String(options.port ?? 3000);
  process.env['DATABASE_URL'] = options.databaseUrl;
  process.env['JWT_SECRET'] = TEST_JWT.secret;
  process.env['JWT_ISSUER'] = TEST_JWT.issuer;
  process.env['JWT_AUDIENCE'] = TEST_JWT.audience;
  process.env['SERVICE_ACCOUNT_KEYS'] = `${serviceAccount.id}:${serviceAccount.hash}:voice-agent:${CASA_XANTAR.id}`;
  if (options.apiDocsEnabled === undefined) delete process.env['API_DOCS_ENABLED'];
  else process.env['API_DOCS_ENABLED'] = String(options.apiDocsEnabled);

  const logs = new TestLogs();
  let builder = Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(LOG_DESTINATION)
    .useValue(logs);
  if (options.now) {
    const frozen = Temporal.Instant.from(options.now);
    builder = builder.overrideProvider(Clock).useValue({ now: () => frozen } satisfies Clock);
  }

  const moduleRef = await builder.compile();
  const app = moduleRef.createNestApplication();
  app.useLogger(false);
  setupApiDocs(app);
  await app.listen(0);

  return { app, baseUrl: await app.getUrl(), serviceAccountKey: serviceAccount.key, logs };
}
