import { describe, expect, it } from 'vitest';

import { ANA, CASA_XANTAR, SATURDAY_DINNER } from '#test/fixtures/casa-xantar.js';
import { userToken } from '#test/support/credentials.js';
import { useTestApp } from '#test/support/e2e.js';

// The app boots against an unreachable database, so any call that gets past auth and validation fails unexpectedly.

describe('Unexpected errors over MCP', () => {
  const api = useTestApp();

  describe('given the database is down', () => {
    describe('when a valid tool call reaches it', () => {
      it('should answer a bare tool error, with no code, details or stack (tool error)', async () => {
        const token = userToken({
          sub: ANA.userId,
          customerId: ANA.id,
          memberships: [{ restaurantId: CASA_XANTAR.id, role: 'customer' }],
        });

        const result = await api.callTool(
          'create_reservation',
          {
            restaurantId: CASA_XANTAR.id,
            customerId: ANA.id,
            partySize: 2,
            date: SATURDAY_DINNER.date,
            time: SATURDAY_DINNER.time,
          },
          { token },
        );

        expect(result.isError).toBe(true);
        expect(result.content).toStrictEqual([
          { type: 'text', text: JSON.stringify({ message: 'Internal server error' }) },
        ]);
      });
    });
  });
});
