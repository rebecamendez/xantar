import type { Actor } from '../../../shared/domain/actor.js';

export const RESTAURANT_ROLES = ['customer', 'staff', 'manager'] as const;
export type RestaurantRole = (typeof RESTAURANT_ROLES)[number];

export interface Membership {
  readonly restaurantId: string;
  readonly role: RestaurantRole;
}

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
}

export type Principal = UserPrincipal | ServiceAccountPrincipal;

/** Matches no customer, so the domain rejects a user without a customer record. */
const NO_CUSTOMER = '';

export function roleIn(principal: UserPrincipal, restaurantId: string): RestaurantRole | null {
  const membership = principal.memberships.find((each) => each.restaurantId === restaurantId);
  return membership?.role ?? null;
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

// Types what `@CurrentUser()` injects.
declare module '@nestjs/authentication' {
  interface AuthenticationTypes {
    user: Principal;
  }
}
