import { z } from 'zod';

const claimsSchema = z.object({
  sub: z.string(),
  customerId: z.uuid(),
  memberships: z.array(z.object({ restaurantId: z.uuid(), role: z.string() })),
});

export type Claims = z.infer<typeof claimsSchema>;

/** Reads the claims to know who the user is. It does not verify the token: the API does that on every call. */
export function readClaims(token: string): Claims | null {
  const payload = token.split('.')[1];
  if (payload === undefined) return null;
  try {
    const json: unknown = JSON.parse(atob(payload.replaceAll('-', '+').replaceAll('_', '/')));
    const parsed = claimsSchema.safeParse(json);
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

const STAFF_ROLES: ReadonlySet<string> = new Set(['staff', 'manager']);

/** Null for a customer. */
export function staffRestaurantId(claims: Claims, preferredId: string): string | null {
  const works = claims.memberships.filter((membership) => STAFF_ROLES.has(membership.role));
  return (works.find((membership) => membership.restaurantId === preferredId) ?? works[0])?.restaurantId ?? null;
}

export function isManagerOf(claims: Claims, restaurantId: string): boolean {
  return claims.memberships.some(
    (membership) => membership.restaurantId === restaurantId && membership.role === 'manager',
  );
}
