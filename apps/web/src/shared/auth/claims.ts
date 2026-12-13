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
