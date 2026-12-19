// Not a command: dev-token.ts and dev-bruno.ts import it.

import { existsSync } from 'node:fs';
import { parseArgs } from 'node:util';

import { JwtSigner } from '@nestjs/authentication';

export interface DevTokenClaims {
  readonly sub: string;
  readonly customerId: string;
  readonly restaurantId: string;
  readonly role: string;
}

/** The seed's customer: Ana, at Casa Xantar. */
export const ANA: DevTokenClaims = {
  sub: 'user-ana',
  customerId: '01900000-0000-7000-8000-000000000101',
  restaurantId: '01900000-0000-7000-8000-000000000001',
  role: 'customer',
};

/** Reads --sub, --customer, --restaurant and --role, Ana's by default; fails on any other option. */
export function claimsFromArgs(): DevTokenClaims & { readonly ttl: `${number}h` } {
  const { values } = parseArgs({
    options: {
      sub: { type: 'string', default: ANA.sub },
      customer: { type: 'string', default: ANA.customerId },
      restaurant: { type: 'string', default: ANA.restaurantId },
      role: { type: 'string', default: ANA.role },
      ttl: { type: 'string', default: '1h' },
    },
  });
  return {
    sub: values.sub,
    customerId: values.customer,
    restaurantId: values.restaurant,
    role: values.role,
    ttl: values.ttl as `${number}h`,
  };
}

/** Signs a user JWT with JWT_SECRET from .env, as the API expects it. */
export function signDevToken(claims: DevTokenClaims, ttl: `${number}h`): string {
  if (existsSync('.env')) process.loadEnvFile('.env');
  const secret = process.env['JWT_SECRET'];
  if (!secret) throw new Error('JWT_SECRET is not set (run pnpm dev:env)');

  const signer = new JwtSigner({
    key: secret,
    issuer: process.env['JWT_ISSUER'] ?? 'xantar',
    audience: process.env['JWT_AUDIENCE'] ?? 'xantar-api',
  });
  return signer.sign(
    {
      sub: claims.sub,
      customerId: claims.customerId,
      memberships: [{ restaurantId: claims.restaurantId, role: claims.role }],
    },
    { ttl },
  );
}
