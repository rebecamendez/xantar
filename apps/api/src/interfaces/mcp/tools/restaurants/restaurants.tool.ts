import { Authenticate } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { type ExecutionContext, Injectable, UseFilters } from '@nestjs/common';
import { McpExecutionContext, Tool } from '@nestjs/mcp';

import { JwtUserProvider } from '#interfaces/auth/authentication/providers/jwt-user.provider.js';
import { ServiceAccountKeyProvider } from '#interfaces/auth/authentication/providers/service-account-key.provider.js';
import { RestaurantAccessPolicy } from '#interfaces/auth/authorization/restaurant-access.policy.js';
import { ToolErrorFilter } from '#interfaces/mcp/errors/tool-error.filter.js';
import type { AddShiftCommand } from '#modules/restaurants/application/add-shift/add-shift.command.js';
import { AddShiftUseCase } from '#modules/restaurants/application/add-shift/add-shift.use-case.js';
import { RemoveShiftUseCase } from '#modules/restaurants/application/remove-shift/remove-shift.use-case.js';
import { WideEventFields } from '#shared/infrastructure/logging/wide-event-fields.decorator.js';

import { type AddShiftRequest, addShiftRequest } from './dtos/add-shift.request.js';
import { type AddShiftResponse, addShiftResponse, toResponse } from './dtos/add-shift.response.js';
import { type RemoveShiftRequest, removeShiftRequest } from './dtos/remove-shift.request.js';
import {
  type RemoveShiftResponse,
  removeShiftResponse,
  toResponse as toRemoveResponse,
} from './dtos/remove-shift.response.js';

function restaurantIdInput(context: ExecutionContext): [string] {
  return [McpExecutionContext.create(context).getInput<{ restaurantId: string }>().restaurantId];
}

@Authenticate({ providers: [JwtUserProvider, ServiceAccountKeyProvider] })
@UseFilters(ToolErrorFilter)
@Injectable()
export class RestaurantsTool {
  constructor(
    private readonly addShift: AddShiftUseCase,
    private readonly removeShift: RemoveShiftUseCase,
  ) {}

  @Tool({
    name: 'add_shift',
    title: 'Add a shift',
    description:
      'Adds a weekly shift to a restaurant: the hours it takes reservations on a weekday. Only a manager of the restaurant can. ' +
      'It must close after it opens, the same day, and not overlap another shift of that day. ' +
      'A refusal comes back as an error with a stable `code`, such as `shift.overlaps`.',
    inputSchema: addShiftRequest,
    outputSchema: addShiftResponse,
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
  })
  @Can(RestaurantAccessPolicy, 'manageRestaurant', restaurantIdInput)
  @WideEventFields({
    request: { schema: addShiftRequest, fields: (request) => ({ shiftWeekday: request.weekday }) },
    response: (response: AddShiftResponse) => ({ shiftId: response.id }),
  })
  public async add(input: AddShiftRequest): Promise<AddShiftResponse> {
    const command: AddShiftCommand = {
      restaurantId: input.restaurantId,
      weekday: input.weekday,
      opensAt: input.opensAt,
      closesAt: input.closesAt,
    };
    const result = await this.addShift.execute(command);
    return toResponse(result);
  }

  @Tool({
    name: 'remove_shift',
    title: 'Remove a shift',
    description:
      'Removes a weekly shift from a restaurant. Only a manager of the restaurant can. ' +
      'Reservations already made keep their table; new ones are no longer taken in those hours. ' +
      'A refusal comes back as an error with a stable `code`, such as `shift.not_found`.',
    inputSchema: removeShiftRequest,
    outputSchema: removeShiftResponse,
    annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: false, openWorldHint: false },
  })
  @Can(RestaurantAccessPolicy, 'manageRestaurant', restaurantIdInput)
  @WideEventFields({
    response: (response: RemoveShiftResponse) => ({ shiftId: response.id }),
  })
  public async remove(input: RemoveShiftRequest): Promise<RemoveShiftResponse> {
    const result = await this.removeShift.execute({ restaurantId: input.restaurantId, shiftId: input.shiftId });
    return toRemoveResponse(result);
  }
}
