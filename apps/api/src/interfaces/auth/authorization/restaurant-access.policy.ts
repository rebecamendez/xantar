import { Policy } from '@nestjs/authorization';

import { type Principal, type Role, roleIn } from '../authentication/principal.js';

const MAY_BOOK: readonly Role[] = ['customer', 'staff', 'manager', 'agent'];
const MAY_CANCEL: readonly Role[] = ['customer', 'staff', 'manager', 'agent'];
const MAY_MODIFY: readonly Role[] = ['customer', 'staff', 'manager'];
const MAY_MARK_NO_SHOW: readonly Role[] = ['staff', 'manager'];
const MAY_LIST_RESERVATIONS: readonly Role[] = ['staff', 'manager'];
const MAY_MANAGE_RESTAURANT: readonly Role[] = ['manager'];

@Policy()
export class RestaurantAccessPolicy {
  public book(principal: Principal | null, restaurantId: string): boolean {
    if (!principal) return false;
    return MAY_BOOK.includes(roleIn(principal, restaurantId));
  }

  public cancel(principal: Principal | null, restaurantId: string): boolean {
    if (!principal) return false;
    return MAY_CANCEL.includes(roleIn(principal, restaurantId));
  }

  public modify(principal: Principal | null, restaurantId: string): boolean {
    if (!principal) return false;
    return MAY_MODIFY.includes(roleIn(principal, restaurantId));
  }

  public listReservations(principal: Principal | null, restaurantId: string): boolean {
    if (!principal) return false;
    return MAY_LIST_RESERVATIONS.includes(roleIn(principal, restaurantId));
  }

  public markNoShow(principal: Principal | null, restaurantId: string): boolean {
    if (!principal) return false;
    return MAY_MARK_NO_SHOW.includes(roleIn(principal, restaurantId));
  }

  public manageRestaurant(principal: Principal | null, restaurantId: string): boolean {
    if (!principal) return false;
    return MAY_MANAGE_RESTAURANT.includes(roleIn(principal, restaurantId));
  }
}
