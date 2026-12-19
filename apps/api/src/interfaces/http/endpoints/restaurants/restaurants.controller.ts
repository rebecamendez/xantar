import { Authenticate } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import {
  Body,
  Controller,
  Delete,
  type ExecutionContext,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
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
import { RemoveShiftUseCase } from '#modules/restaurants/application/remove-shift/remove-shift.use-case.js';
import { WideEventFields } from '#shared/infrastructure/logging/wide-event-fields.decorator.js';

import { type AddShiftRequest, addShiftRequest } from './dtos/add-shift.request.js';
import { type AddShiftResponse, addShiftResponse, toResponse } from './dtos/add-shift.response.js';
import {
  type RemoveShiftResponse,
  removeShiftResponse,
  toResponse as toRemoveResponse,
} from './dtos/remove-shift.response.js';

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
    private readonly addShift: AddShiftUseCase,
    private readonly removeShift: RemoveShiftUseCase,
  ) {}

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
}
