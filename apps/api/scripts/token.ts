/**
 * Mints a user JWT for local development, signed with JWT_SECRET from .env.
 *
 *   pnpm dev:token --sub user-ana --customer <customerId> --restaurant <restaurantId> --role customer
 *
 * Defaults match the seed: Ana, customer of Casa Xantar.
 */
import { existsSync } from 'node:fs';
import { parseArgs } from 'node:util';

import { JwtSigner } from '@nestjs/authentication';

if (existsSync('.env')) process.loadEnvFile('.env');

const { values } = parseArgs({
  options: {
    sub: { type: 'string', default: 'user-ana' },
    customer: { type: 'string', default: '01900000-0000-7000-8000-000000000101' },
    restaurant: { type: 'string', default: '01900000-0000-7000-8000-000000000001' },
    role: { type: 'string', default: 'customer' },
    ttl: { type: 'string', default: '1h' },
  },
});

const secret = process.env['JWT_SECRET'];
if (!secret) throw new Error('JWT_SECRET is not set (copy .env.example to .env)');

const signer = new JwtSigner({
  key: secret,
  issuer: process.env['JWT_ISSUER'] ?? 'xantar',
  audience: process.env['JWT_AUDIENCE'] ?? 'xantar-api',
});

console.log(
  signer.sign(
    {
      sub: values.sub,
      customerId: values.customer,
      memberships: [{ restaurantId: values.restaurant, role: values.role }],
    },
    { ttl: values.ttl as `${number}h` },
  ),
);
