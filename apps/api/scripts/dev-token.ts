/**
 * Mints a user JWT for local development, signed with JWT_SECRET from .env.
 *
 *   pnpm dev:token --sub user-ana --customer <customerId> --restaurant <restaurantId> --role customer
 *
 * Defaults match the seed: Ana, customer of Casa Xantar.
 */
import { parseArgs } from 'node:util';

import { ANA, signDevToken } from './sign-token.js';

const { values } = parseArgs({
  options: {
    sub: { type: 'string', default: ANA.sub },
    customer: { type: 'string', default: ANA.customerId },
    restaurant: { type: 'string', default: ANA.restaurantId },
    role: { type: 'string', default: ANA.role },
    ttl: { type: 'string', default: '1h' },
  },
});

console.log(
  signDevToken(
    { sub: values.sub, customerId: values.customer, restaurantId: values.restaurant, role: values.role },
    values.ttl as `${number}h`,
  ),
);
