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
import type { AddTableCommand } from '#modules/restaurants/application/add-table/add-table.command.js';
import { AddTableUseCase } from '#modules/restaurants/application/add-table/add-table.use-case.js';
import { GetRestaurantSetupUseCase } from '#modules/restaurants/application/get-restaurant-setup/get-restaurant-setup.use-case.js';
import { RemoveShiftUseCase } from '#modules/restaurants/application/remove-shift/remove-shift.use-case.js';
import { RemoveTableUseCase } from '#modules/restaurants/application/remove-table/remove-table.use-case.js';
import type { UpdateTableCommand } from '#modules/restaurants/application/update-table/update-table.command.js';
import { UpdateTableUseCase } from '#modules/restaurants/application/update-table/update-table.use-case.js';
import { WideEventFields } from '#shared/infrastructure/logging/wide-event-fields.decorator.js';

import { type AddShiftRequest, addShiftRequest } from './dtos/add-shift.request.js';
import { type AddShiftResponse, addShiftResponse, toResponse } from './dtos/add-shift.response.js';
import { type AddTableRequest, addTableRequest } from './dtos/add-table.request.js';
import {
  type AddTableResponse,
  addTableResponse,
  toResponse as toAddTableResponse,
} from './dtos/add-table.response.js';
import { type GetRestaurantSetupRequest, getRestaurantSetupRequest } from './dtos/get-restaurant-setup.request.js';
import {
  type GetRestaurantSetupResponse,
  getRestaurantSetupResponse,
  toResponse as toSetupResponse,
} from './dtos/get-restaurant-setup.response.js';
import { type RemoveShiftRequest, removeShiftRequest } from './dtos/remove-shift.request.js';
import {
  type RemoveShiftResponse,
  removeShiftResponse,
  toResponse as toRemoveResponse,
} from './dtos/remove-shift.response.js';
import { type RemoveTableRequest, removeTableRequest } from './dtos/remove-table.request.js';
import {
  type RemoveTableResponse,
  removeTableResponse,
  toResponse as toRemoveTableResponse,
} from './dtos/remove-table.response.js';
import { type UpdateTableRequest, updateTableRequest } from './dtos/update-table.request.js';
import {
  toResponse as toUpdateTableResponse,
  type UpdateTableResponse,
  updateTableResponse,
} from './dtos/update-table.response.js';

function restaurantIdInput(context: ExecutionContext): [string] {
  return [McpExecutionContext.create(context).getInput<{ restaurantId: string }>().restaurantId];
}

@Authenticate({ providers: [JwtUserProvider, ServiceAccountKeyProvider] })
@UseFilters(ToolErrorFilter)
@Injectable()
export class RestaurantsTool {
  constructor(
    private readonly getSetup: GetRestaurantSetupUseCase,
    private readonly addShift: AddShiftUseCase,
    private readonly removeShift: RemoveShiftUseCase,
    private readonly addTable: AddTableUseCase,
    private readonly updateTable: UpdateTableUseCase,
    private readonly removeTable: RemoveTableUseCase,
  ) {}

  @Tool({
    name: 'get_restaurant_setup',
    title: "Read a restaurant's shifts and tables",
    description:
      "Reads a restaurant's weekly shifts and its tables, each with its id. Only a manager of the restaurant can. " +
      'A refusal comes back as an error with a stable `code`, such as `restaurant.not_found`.',
    inputSchema: getRestaurantSetupRequest,
    outputSchema: getRestaurantSetupResponse,
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  })
  @Can(RestaurantAccessPolicy, 'manageRestaurant', restaurantIdInput)
  public async getOne(input: GetRestaurantSetupRequest): Promise<GetRestaurantSetupResponse> {
    return toSetupResponse(await this.getSetup.execute({ restaurantId: input.restaurantId }));
  }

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

  @Tool({
    name: 'add_table',
    title: 'Add a table',
    description:
      'Adds a table to a restaurant, with its code, capacity and zone. Only a manager of the restaurant can. ' +
      'A refusal comes back as an error with a stable `code`, such as `table.code_taken`.',
    inputSchema: addTableRequest,
    outputSchema: addTableResponse,
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
  })
  @Can(RestaurantAccessPolicy, 'manageRestaurant', restaurantIdInput)
  @WideEventFields({ response: (response: AddTableResponse) => ({ tableId: response.id }) })
  public async addOneTable(input: AddTableRequest): Promise<AddTableResponse> {
    const command: AddTableCommand = {
      restaurantId: input.restaurantId,
      code: input.code,
      capacity: input.capacity,
      zone: input.zone,
    };
    return toAddTableResponse(await this.addTable.execute(command));
  }

  @Tool({
    name: 'update_table',
    title: 'Change a table',
    description:
      "Changes a table's code, capacity and zone. Only a manager of the restaurant can. " +
      'A capacity below a party with an active reservation to come is refused. ' +
      'A refusal comes back as an error with a stable `code`, such as `table.too_small_for_reservations`.',
    inputSchema: updateTableRequest,
    outputSchema: updateTableResponse,
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  })
  @Can(RestaurantAccessPolicy, 'manageRestaurant', restaurantIdInput)
  @WideEventFields({ response: (response: UpdateTableResponse) => ({ tableId: response.id }) })
  public async updateOneTable(input: UpdateTableRequest): Promise<UpdateTableResponse> {
    const command: UpdateTableCommand = {
      restaurantId: input.restaurantId,
      tableId: input.tableId,
      code: input.code,
      capacity: input.capacity,
      zone: input.zone,
    };
    return toUpdateTableResponse(await this.updateTable.execute(command));
  }

  @Tool({
    name: 'remove_table',
    title: 'Remove a table',
    description:
      'Removes a table from a restaurant. Only a manager of the restaurant can. ' +
      'A table with active reservations to come is refused. ' +
      'A refusal comes back as an error with a stable `code`, such as `table.has_upcoming_reservations`.',
    inputSchema: removeTableRequest,
    outputSchema: removeTableResponse,
    annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: false, openWorldHint: false },
  })
  @Can(RestaurantAccessPolicy, 'manageRestaurant', restaurantIdInput)
  @WideEventFields({ response: (response: RemoveTableResponse) => ({ tableId: response.id }) })
  public async removeOneTable(input: RemoveTableRequest): Promise<RemoveTableResponse> {
    return toRemoveTableResponse(
      await this.removeTable.execute({ restaurantId: input.restaurantId, tableId: input.tableId }),
    );
  }
}
