/**
 * Mints a user JWT for local development, signed with JWT_SECRET from .env.
 *
 *   pnpm dev:token --sub user-ana --customer <customerId> --restaurant <restaurantId> --role customer --ttl 1h
 *
 * Defaults match the seed: Ana, customer of Casa Xantar.
 */
import { parseArgs } from 'node:util';

import { claimsFromArgs, signDevToken } from './sign-token.js';

const { values } = parseArgs({ strict: false, options: { ttl: { type: 'string', default: '1h' } } });

console.log(signDevToken(claimsFromArgs(), String(values.ttl) as `${number}h`));
