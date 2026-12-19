import { Policy } from '@nestjs/authorization';

import { type Principal, type Role, roleIn } from '../authentication/principal.js';

const MAY_BOOK: readonly Role[] = ['customer', 'staff', 'manager', 'agent'];

@Policy()
export class RestaurantAccessPolicy {
  public book(principal: Principal | null, restaurantId: string): boolean {
    if (!principal) return false;
    return MAY_BOOK.includes(roleIn(principal, restaurantId));
  }
}
