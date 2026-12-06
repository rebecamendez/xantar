import { describe, expect, it } from 'vitest';

import { useTestApp } from '#test/support/e2e.js';

describe('HealthController over HTTP', () => {
  const api = useTestApp();

  describe('Health check (GET /health)', () => {
    describe('given the API is running', () => {
      describe('when a client asks for the health check', () => {
        it('should report the API is up (200 OK)', async () => {
          const response = await api.get('/health');

          expect(response.status).toBe(200);
          expect(await response.json()).toEqual({ status: 'ok' });
        });
      });
    });
  });
});
