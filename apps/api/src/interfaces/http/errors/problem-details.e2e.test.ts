import { describe, expect, it } from 'vitest';

import { ANA, CASA_XANTAR, SATURDAY_DINNER } from '#test/fixtures/casa-xantar.js';
import { userToken } from '#test/support/credentials.js';
import { useTestApp } from '#test/support/e2e.js';

// The app boots against an unreachable database, so any call that gets past auth and validation fails unexpectedly.

describe('Unexpected errors over HTTP', () => {
  const api = useTestApp();

  describe('given the database is down', () => {
    describe('when a valid request reaches it', () => {
      it('should answer a bare problem, with no message or stack (500 Internal Server Error)', async () => {
        const token = userToken({
          sub: ANA.userId,
          customerId: ANA.id,
          memberships: [{ restaurantId: CASA_XANTAR.id, role: 'customer' }],
        });

        const response = await api.post(
          `/restaurants/${CASA_XANTAR.id}/reservations`,
          { customerId: ANA.id, partySize: 2, date: SATURDAY_DINNER.date, time: SATURDAY_DINNER.time },
          { token },
        );

        expect(response.status).toBe(500);
        expect(response.headers.get('content-type')).toContain('application/problem+json');
        expect(await response.json()).toStrictEqual({
          type: 'about:blank',
          title: 'Internal Server Error',
          status: 500,
        });
      });
    });
  });
});

describe('Validation errors over HTTP', () => {
  const api = useTestApp();

  describe('given a body that breaks the schema', () => {
    it('should write the wide event with error.type validation (400 Bad Request)', async () => {
      const token = userToken({
        sub: ANA.userId,
        customerId: ANA.id,
        memberships: [{ restaurantId: CASA_XANTAR.id, role: 'customer' }],
      });
      api.logs.clear();

      const response = await api.post(`/restaurants/${CASA_XANTAR.id}/reservations`, { partySize: 0 }, { token });

      expect(response.status).toBe(400);
      expect(api.logs.wideEvents()).toMatchObject([{ level: 'warn', outcome: 'refused', 'error.type': 'validation' }]);
    });
  });
});
