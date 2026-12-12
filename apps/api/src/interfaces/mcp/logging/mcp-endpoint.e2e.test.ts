import { describe, expect, it } from 'vitest';

import { useTestApp } from '#test/support/e2e.js';

describe('MCP endpoint over HTTP', () => {
  const api = useTestApp();

  describe('POST /mcp', () => {
    describe('given an invalid token', () => {
      it('should write one wide event for the refused request (401 Unauthorized)', async () => {
        api.logs.clear();

        const response = await api.request('POST', '/mcp', { body: {}, token: 'not-a-valid-token' });

        expect(response.status).toBe(401);
        expect(api.logs.wideEvents()).toMatchObject([
          {
            level: 'warn',
            msg: 'MCP request',
            outcome: 'refused',
            'error.type': 'auth.unauthenticated',
            'http.response.status_code': 401,
          },
        ]);
      });
    });
  });
});
