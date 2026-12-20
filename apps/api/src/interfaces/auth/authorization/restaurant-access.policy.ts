import { Policy } from '@nestjs/authorization';
import type { ExecutionContext } from '@nestjs/common';
import { McpExecutionContext } from '@nestjs/mcp';
import type { Request } from 'express';

import { type Principal, type Role, roleIn } from '../authentication/principal.js';

const MAY_BOOK: readonly Role[] = ['customer', 'staff', 'manager', 'agent'];
const MAY_CANCEL: readonly Role[] = ['customer', 'staff', 'manager', 'agent'];
const MAY_MODIFY: readonly Role[] = ['customer', 'staff', 'manager'];
const MAY_MARK_NO_SHOW: readonly Role[] = ['staff', 'manager'];
const MAY_LIST_RESERVATIONS: readonly Role[] = ['staff', 'manager'];
const MAY_MANAGE_RESTAURANT: readonly Role[] = ['manager'];

/** The `@Can` arguments of an HTTP route under `restaurants/:restaurantId`. */
export function restaurantIdParam(context: ExecutionContext): [string] {
  const value = context.switchToHttp().getRequest<Request>().params['restaurantId'];
  return [typeof value === 'string' ? value : ''];
}

/** The `@Can` arguments of an MCP tool whose input has a `restaurantId`. */
export function restaurantIdInput(context: ExecutionContext): [string] {
  return [McpExecutionContext.create(context).getInput<{ restaurantId: string }>().restaurantId];
}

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
