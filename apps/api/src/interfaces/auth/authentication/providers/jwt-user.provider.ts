import { AuthenticationRegistry, JwtBearerProvider, type JwtClaims } from '@nestjs/authentication';
import { Injectable } from '@nestjs/common';
import { z } from 'zod';

import { type Principal, RESTAURANT_ROLES } from '../principal.js';

const userClaims = z.object({
  sub: z.string().min(1),
  customerId: z.string().nullable().optional(),
  memberships: z.array(z.object({ restaurantId: z.string(), role: z.enum(RESTAURANT_ROLES) })).default([]),
});

/** Roles travel in the token and cannot be revoked, so a token older than this is refused, whatever its `exp` says. */
const MAX_TOKEN_AGE = '1h';

/** Key, issuer and audience come from AuthenticationModule's `accessToken` option. */
@Injectable()
export class JwtUserProvider extends JwtBearerProvider<Principal> {
  constructor(registry: AuthenticationRegistry) {
    super({ maxAge: MAX_TOKEN_AGE });
    registry.registerProvider(this, { order: 1 });
  }

  protected validate(claims: JwtClaims): Principal | null {
    const parsed = userClaims.safeParse(claims);
    if (!parsed.success) return null;

    return {
      kind: 'user',
      userId: parsed.data.sub,
      customerId: parsed.data.customerId ?? null,
      memberships: parsed.data.memberships,
    };
  }
}
