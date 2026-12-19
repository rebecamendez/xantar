import { describe, expect, it } from 'vitest';

import { ANA, CASA_XANTAR } from '#test/fixtures/casa-xantar.js';
import { newServiceAccountKey, userToken } from '#test/support/credentials.js';
import { useTestApp } from '#test/support/e2e.js';

// An accepted credential gets past authentication and @Can, and stops at body validation (400). No call reaches the database, so no container.

const SECRET_FROM_ANOTHER_ISSUER = 'another-identity-provider-secret-0123456789';
const ISSUED_LONG_AGO = new Date('2026-01-01T00:00:00Z');
const A_CENTURY = '5200w';

describe('Authentication', () => {
  const api = useTestApp();

  function callWith(credential: string): Promise<Response> {
    return api.post(`/restaurants/${CASA_XANTAR.id}/reservations`, {}, { token: credential });
  }

  describe('given a user token', () => {
    describe('when it is signed by the identity provider for this API', () => {
      it('should accept it, and reach request validation (400 Bad Request)', async () => {
        const response = await callWith(userToken({ sub: ANA.userId }));

        expect(response.status).toBe(400);
      });
    });

    describe('when it was issued for another audience', () => {
      it('should refuse it (401 Unauthorized)', async () => {
        const response = await callWith(userToken({ sub: ANA.userId }, { audience: 'another-api' }));

        expect(response.status).toBe(401);
      });
    });

    describe('when it comes from another issuer', () => {
      it('should refuse it (401 Unauthorized)', async () => {
        const response = await callWith(userToken({ sub: ANA.userId }, { issuer: 'another-issuer' }));

        expect(response.status).toBe(401);
      });
    });

    describe('when it is signed with another key', () => {
      it('should refuse it (401 Unauthorized)', async () => {
        const response = await callWith(userToken({ sub: ANA.userId }, { secret: SECRET_FROM_ANOTHER_ISSUER }));

        expect(response.status).toBe(401);
      });
    });

    describe('when it was issued more than 8 hours ago, even if it has not expired', () => {
      it('should refuse it (401 Unauthorized)', async () => {
        const oldToken = userToken({ sub: ANA.userId }, { issuedAt: ISSUED_LONG_AGO, ttl: A_CENTURY });

        const response = await callWith(oldToken);

        expect(response.status).toBe(401);
      });
    });

    describe('when its claims are not the ones Xantar expects', () => {
      it('should refuse it (401 Unauthorized)', async () => {
        const unknownRole = userToken({
          sub: ANA.userId,
          memberships: [{ restaurantId: CASA_XANTAR.id, role: 'owner' as 'manager' }],
        });

        const response = await callWith(unknownRole);

        expect(response.status).toBe(401);
      });
    });

    describe('when an id in its claims is not a UUID', () => {
      it('should refuse it when the restaurant id is not a UUID (401 Unauthorized)', async () => {
        const malformedId = userToken({
          sub: ANA.userId,
          memberships: [{ restaurantId: 'casa-xantar', role: 'manager' }],
        });

        const response = await callWith(malformedId);

        expect(response.status).toBe(401);
      });

      it('should refuse it when the customer id is not a UUID (401 Unauthorized)', async () => {
        const malformedId = userToken({
          sub: ANA.userId,
          customerId: 'ana',
        });

        const response = await callWith(malformedId);

        expect(response.status).toBe(401);
      });
    });
  });

  describe('given a service account key', () => {
    describe('when it is configured for this environment', () => {
      it('should accept it, and reach request validation (400 Bad Request)', async () => {
        const response = await callWith(api.serviceAccountKey);

        expect(response.status).toBe(400);
      });
    });

    describe('when it is not configured here, as a key from another environment', () => {
      it('should refuse it (401 Unauthorized)', async () => {
        const response = await callWith(newServiceAccountKey().key);

        expect(response.status).toBe(401);
      });
    });

    describe('when its id is known but its secret is wrong', () => {
      it('should refuse it (401 Unauthorized)', async () => {
        const key = api.serviceAccountKey;
        const tampered = `${key.slice(0, -1)}${key.endsWith('A') ? 'B' : 'A'}`;

        const response = await callWith(tampered);

        expect(response.status).toBe(401);
      });
    });
  });
});
