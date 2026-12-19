import { Authenticate } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import {
  Body,
  Controller,
  Delete,
  type ExecutionContext,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';

import { JwtUserProvider } from '#interfaces/auth/authentication/providers/jwt-user.provider.js';
import { ServiceAccountKeyProvider } from '#interfaces/auth/authentication/providers/service-account-key.provider.js';
import { RestaurantAccessPolicy } from '#interfaces/auth/authorization/restaurant-access.policy.js';
import { ApiProblemResponses } from '#interfaces/http/errors/problem-responses.decorator.js';
import { ApiSuccessResponse } from '#interfaces/http/responses/success-response.decorator.js';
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
import {
  type GetRestaurantSetupResponse,
  getRestaurantSetupResponse,
  toResponse as toSetupResponse,
} from './dtos/get-restaurant-setup.response.js';
import {
  type RemoveShiftResponse,
  removeShiftResponse,
  toResponse as toRemoveResponse,
} from './dtos/remove-shift.response.js';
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

function restaurantIdParam(context: ExecutionContext): [string] {
  const value = context.switchToHttp().getRequest<Request>().params['restaurantId'];
  return [typeof value === 'string' ? value : ''];
}

@ApiTags('restaurants')
@ApiBearerAuth()
@Authenticate({ providers: [JwtUserProvider, ServiceAccountKeyProvider] })
@Controller('restaurants/:restaurantId')
export class RestaurantsController {
  constructor(
    private readonly getSetup: GetRestaurantSetupUseCase,
    private readonly addShift: AddShiftUseCase,
    private readonly removeShift: RemoveShiftUseCase,
    private readonly addTable: AddTableUseCase,
    private readonly updateTable: UpdateTableUseCase,
    private readonly removeTable: RemoveTableUseCase,
  ) {}

  @Get()
  @Can(RestaurantAccessPolicy, 'manageRestaurant', restaurantIdParam)
  @ApiOperation({ operationId: 'getRestaurantSetup', summary: "Read a restaurant's shifts and tables" })
  @ApiParam({ name: 'restaurantId', format: 'uuid', example: '01900000-0000-7000-8000-000000000001' })
  @ApiSuccessResponse(HttpStatus.OK, getRestaurantSetupResponse, 'The restaurant with its shifts and tables.')
  @ApiProblemResponses(400, 401, 403, 404)
  public async getOne(@Param('restaurantId', ParseUUIDPipe) restaurantId: string): Promise<GetRestaurantSetupResponse> {
    return toSetupResponse(await this.getSetup.execute({ restaurantId }));
  }

  @Post('shifts')
  @HttpCode(HttpStatus.CREATED)
  @Can(RestaurantAccessPolicy, 'manageRestaurant', restaurantIdParam)
  @WideEventFields({
    request: { schema: addShiftRequest, fields: (request) => ({ shiftWeekday: request.weekday }) },
    response: (response: AddShiftResponse) => ({ shiftId: response.id }),
  })
  @ApiOperation({ operationId: 'addShift', summary: 'Add a shift' })
  @ApiParam({ name: 'restaurantId', format: 'uuid', example: '01900000-0000-7000-8000-000000000001' })
  @ApiSuccessResponse(HttpStatus.CREATED, addShiftResponse, 'The shift is added.')
  @ApiProblemResponses(400, 401, 403, 404, 409, 422)
  public async add(
    @Param('restaurantId', ParseUUIDPipe) restaurantId: string,
    @Body({ schema: addShiftRequest }) request: AddShiftRequest,
  ): Promise<AddShiftResponse> {
    const command: AddShiftCommand = {
      restaurantId,
      weekday: request.weekday,
      opensAt: request.opensAt,
      closesAt: request.closesAt,
    };
    const result = await this.addShift.execute(command);
    return toResponse(result);
  }

  @Delete('shifts/:shiftId')
  @HttpCode(HttpStatus.OK)
  @Can(RestaurantAccessPolicy, 'manageRestaurant', restaurantIdParam)
  @WideEventFields({
    response: (response: RemoveShiftResponse) => ({ shiftId: response.id }),
  })
  @ApiOperation({ operationId: 'removeShift', summary: 'Remove a shift' })
  @ApiParam({ name: 'restaurantId', format: 'uuid', example: '01900000-0000-7000-8000-000000000001' })
  @ApiParam({ name: 'shiftId', format: 'uuid', example: '01900000-0000-7000-8000-000000001000' })
  @ApiSuccessResponse(HttpStatus.OK, removeShiftResponse, 'The shift is removed.')
  @ApiProblemResponses(400, 401, 403, 404)
  public async remove(
    @Param('restaurantId', ParseUUIDPipe) restaurantId: string,
    @Param('shiftId', ParseUUIDPipe) shiftId: string,
  ): Promise<RemoveShiftResponse> {
    const result = await this.removeShift.execute({ restaurantId, shiftId });
    return toRemoveResponse(result);
  }

  @Post('tables')
  @HttpCode(HttpStatus.CREATED)
  @Can(RestaurantAccessPolicy, 'manageRestaurant', restaurantIdParam)
  @WideEventFields({ response: (response: AddTableResponse) => ({ tableId: response.id }) })
  @ApiOperation({ operationId: 'addTable', summary: 'Add a table' })
  @ApiParam({ name: 'restaurantId', format: 'uuid', example: '01900000-0000-7000-8000-000000000001' })
  @ApiSuccessResponse(HttpStatus.CREATED, addTableResponse, 'The table is added.')
  @ApiProblemResponses(400, 401, 403, 404, 409)
  public async addOne(
    @Param('restaurantId', ParseUUIDPipe) restaurantId: string,
    @Body({ schema: addTableRequest }) request: AddTableRequest,
  ): Promise<AddTableResponse> {
    const command: AddTableCommand = {
      restaurantId,
      code: request.code,
      capacity: request.capacity,
      zone: request.zone,
    };
    return toAddTableResponse(await this.addTable.execute(command));
  }

  @Put('tables/:tableId')
  @HttpCode(HttpStatus.OK)
  @Can(RestaurantAccessPolicy, 'manageRestaurant', restaurantIdParam)
  @WideEventFields({ response: (response: UpdateTableResponse) => ({ tableId: response.id }) })
  @ApiOperation({ operationId: 'updateTable', summary: 'Change a table' })
  @ApiParam({ name: 'restaurantId', format: 'uuid', example: '01900000-0000-7000-8000-000000000001' })
  @ApiParam({ name: 'tableId', format: 'uuid', example: '01900000-0000-7000-8000-000000002000' })
  @ApiSuccessResponse(HttpStatus.OK, updateTableResponse, 'The table is changed.')
  @ApiProblemResponses(400, 401, 403, 404, 409)
  public async updateOne(
    @Param('restaurantId', ParseUUIDPipe) restaurantId: string,
    @Param('tableId', ParseUUIDPipe) tableId: string,
    @Body({ schema: updateTableRequest }) request: UpdateTableRequest,
  ): Promise<UpdateTableResponse> {
    const command: UpdateTableCommand = {
      restaurantId,
      tableId,
      code: request.code,
      capacity: request.capacity,
      zone: request.zone,
    };
    return toUpdateTableResponse(await this.updateTable.execute(command));
  }

  @Delete('tables/:tableId')
  @HttpCode(HttpStatus.OK)
  @Can(RestaurantAccessPolicy, 'manageRestaurant', restaurantIdParam)
  @WideEventFields({ response: (response: RemoveTableResponse) => ({ tableId: response.id }) })
  @ApiOperation({ operationId: 'removeTable', summary: 'Remove a table' })
  @ApiParam({ name: 'restaurantId', format: 'uuid', example: '01900000-0000-7000-8000-000000000001' })
  @ApiParam({ name: 'tableId', format: 'uuid', example: '01900000-0000-7000-8000-000000002000' })
  @ApiSuccessResponse(HttpStatus.OK, removeTableResponse, 'The table is removed.')
  @ApiProblemResponses(400, 401, 403, 404, 409)
  public async removeOne(
    @Param('restaurantId', ParseUUIDPipe) restaurantId: string,
    @Param('tableId', ParseUUIDPipe) tableId: string,
  ): Promise<RemoveTableResponse> {
    return toRemoveTableResponse(await this.removeTable.execute({ restaurantId, tableId }));
  }
}
