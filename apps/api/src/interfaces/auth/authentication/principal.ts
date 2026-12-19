import type { Actor } from '../../../shared/domain/actor.js';
import type { LogFields } from '../../../shared/domain/log-fields.js';

export const RESTAURANT_ROLES = ['customer', 'staff', 'manager'] as const;
export type RestaurantRole = (typeof RESTAURANT_ROLES)[number];

export interface Membership {
  readonly restaurantId: string;
  readonly role: RestaurantRole;
}

/** What a caller is in a restaurant. Service accounts are always `agent`; people have one of the others. */
export type Role = RestaurantRole | 'agent';

export interface UserPrincipal {
  readonly kind: 'user';
  readonly userId: string;
  readonly customerId: string | null;
  readonly memberships: readonly Membership[];
}

export interface ServiceAccountPrincipal {
  readonly kind: 'service_account';
  readonly serviceAccountId: string;
  readonly name: string;
  readonly restaurantIds: readonly string[];
}

export type Principal = UserPrincipal | ServiceAccountPrincipal;

/** Matches no customer, so the domain rejects a user without a customer record. */
const NO_CUSTOMER = '';

export function roleIn(principal: Principal, restaurantId: string): Role | null {
  switch (principal.kind) {
    case 'service_account':
      return principal.restaurantIds.includes(restaurantId) ? 'agent' : null;
    case 'user':
      return principal.memberships.find((each) => each.restaurantId === restaurantId)?.role ?? null;
  }
}

export function toActor(principal: Principal, restaurantId: string): Actor {
  switch (principal.kind) {
    case 'service_account':
      return { kind: 'service_account', serviceAccountId: principal.serviceAccountId };
    case 'user': {
      const role = roleIn(principal, restaurantId);
      if (role === 'staff' || role === 'manager') return { kind: 'staff' };
      return { kind: 'customer', customerId: principal.customerId ?? NO_CUSTOMER };
    }
  }
}

function isPrincipal(value: unknown): value is Principal {
  return (
    typeof value === 'object' &&
    value !== null &&
    'kind' in value &&
    (value.kind === 'user' || value.kind === 'service_account')
  );
}

/** The kind and the id of the caller, nothing else about them. */
export function actorFieldsOf(request: unknown): Pick<LogFields, 'actorKind' | 'actorId'> {
  const user: unknown = typeof request === 'object' && request !== null && 'user' in request ? request.user : undefined;
  if (!isPrincipal(user)) return {};
  return user.kind === 'user'
    ? { actorKind: 'user', actorId: user.userId }
    : { actorKind: 'service_account', actorId: user.serviceAccountId };
}

// Types what `@CurrentUser()` injects.
declare module '@nestjs/authentication' {
  interface AuthenticationTypes {
    user: Principal;
  }
}
