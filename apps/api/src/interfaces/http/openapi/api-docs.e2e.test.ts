import { describe, expect, it } from 'vitest';

import { useTestApp } from '#test/support/e2e.js';

describe('API docs over HTTP (GET /docs)', () => {
  const deployedApp = useTestApp();
  const localApp = useTestApp({ apiDocsEnabled: true, port: 3100 });

  describe('given API_DOCS_ENABLED is not set, as in a deployed environment', () => {
    describe('when a client asks for the interactive docs', () => {
      it('should not serve them (404 Not Found)', async () => {
        const response = await deployedApp.get('/docs');

        expect(response.status).toBe(404);
      });
    });
  });

  describe('given API_DOCS_ENABLED is true, as in local development', () => {
    describe('when a client asks for the interactive docs', () => {
      it('should serve the Swagger UI (200 OK)', async () => {
        const response = await localApp.get('/docs');

        expect(response.status).toBe(200);
        expect(response.headers.get('content-type')).toContain('text/html');
      });

      it('should advertise the configured port in the OpenAPI document (200 OK)', async () => {
        const response = await localApp.get('/docs-json');

        expect(response.status).toBe(200);
        expect(await response.json()).toMatchObject({
          servers: [{ url: 'http://localhost:3100' }],
        });
      });
    });
  });
});
