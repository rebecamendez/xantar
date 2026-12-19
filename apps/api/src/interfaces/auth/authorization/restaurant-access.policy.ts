import { Policy } from '@nestjs/authorization';

import { type Principal, roleIn } from '../authentication/principal.js';

@Policy()
export class RestaurantAccessPolicy {
  public book(principal: Principal | null, restaurantId: string): boolean {
    if (!principal) return false;
    return roleIn(principal, restaurantId) !== null;
  }
}
