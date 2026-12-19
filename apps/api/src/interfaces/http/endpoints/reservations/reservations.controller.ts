import { Authenticate, CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import {
  Body,
  Controller,
  type ExecutionContext,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';

import { type Principal, toActor } from '#interfaces/auth/authentication/principal.js';
import { JwtUserProvider } from '#interfaces/auth/authentication/providers/jwt-user.provider.js';
import { ServiceAccountKeyProvider } from '#interfaces/auth/authentication/providers/service-account-key.provider.js';
import { RestaurantAccessPolicy } from '#interfaces/auth/authorization/restaurant-access.policy.js';
import { ApiProblemResponses } from '#interfaces/http/errors/problem-responses.decorator.js';
import { ApiSuccessResponse } from '#interfaces/http/responses/success-response.decorator.js';
import type { CancelReservationCommand } from '#modules/reservations/application/cancel-reservation/cancel-reservation.command.js';
import { CancelReservationUseCase } from '#modules/reservations/application/cancel-reservation/cancel-reservation.use-case.js';
import type { CheckAvailabilityQuery } from '#modules/reservations/application/check-availability/check-availability.query.js';
import { CheckAvailabilityUseCase } from '#modules/reservations/application/check-availability/check-availability.use-case.js';
import type { CreateReservationCommand } from '#modules/reservations/application/create-reservation/create-reservation.command.js';
import { CreateReservationUseCase } from '#modules/reservations/application/create-reservation/create-reservation.use-case.js';
import { ListDayReservationsUseCase } from '#modules/reservations/application/list-day-reservations/list-day-reservations.use-case.js';
import type { MarkNoShowCommand } from '#modules/reservations/application/mark-no-show/mark-no-show.command.js';
import { MarkNoShowUseCase } from '#modules/reservations/application/mark-no-show/mark-no-show.use-case.js';
import type { ModifyReservationCommand } from '#modules/reservations/application/modify-reservation/modify-reservation.command.js';
import { ModifyReservationUseCase } from '#modules/reservations/application/modify-reservation/modify-reservation.use-case.js';
import { WideEventFields } from '#shared/infrastructure/logging/wide-event-fields.decorator.js';

import {
  type CancelReservationResponse,
  cancelReservationResponse,
  toResponse as toCancelResponse,
} from './dtos/cancel-reservation.response.js';
import { type CheckAvailabilityRequest, checkAvailabilityRequest } from './dtos/check-availability.request.js';
import {
  type CheckAvailabilityResponse,
  checkAvailabilityResponse,
  toResponse as toAvailabilityResponse,
} from './dtos/check-availability.response.js';
import { type CreateReservationRequest, createReservationRequest } from './dtos/create-reservation.request.js';
import {
  type CreateReservationResponse,
  createReservationResponse,
  toResponse,
} from './dtos/create-reservation.response.js';
import { type ListDayReservationsRequest, listDayReservationsRequest } from './dtos/list-day-reservations.request.js';
import {
  type ListDayReservationsResponse,
  listDayReservationsResponse,
  toResponse as toDayResponse,
} from './dtos/list-day-reservations.response.js';
import {
  type MarkNoShowResponse,
  markNoShowResponse,
  toResponse as toNoShowResponse,
} from './dtos/mark-no-show.response.js';
import { type ModifyReservationRequest, modifyReservationRequest } from './dtos/modify-reservation.request.js';
import {
  type ModifyReservationResponse,
  modifyReservationResponse,
  toResponse as toModifyResponse,
} from './dtos/modify-reservation.response.js';

function restaurantIdParam(context: ExecutionContext): [string] {
  const value = context.switchToHttp().getRequest<Request>().params['restaurantId'];
  return [typeof value === 'string' ? value : ''];
}

@ApiTags('reservations')
@ApiBearerAuth()
@Authenticate({ providers: [JwtUserProvider, ServiceAccountKeyProvider] })
@Controller('restaurants/:restaurantId')
export class ReservationsController {
  constructor(
    private readonly createReservation: CreateReservationUseCase,
    private readonly checkAvailability: CheckAvailabilityUseCase,
    private readonly cancelReservation: CancelReservationUseCase,
    private readonly modifyReservation: ModifyReservationUseCase,
    private readonly markNoShow: MarkNoShowUseCase,
    private readonly listDayReservations: ListDayReservationsUseCase,
  ) {}

  @Get('reservations')
  @Can(RestaurantAccessPolicy, 'listReservations', restaurantIdParam)
  @WideEventFields({
    request: { schema: listDayReservationsRequest, fields: (request) => ({ reservationDate: request.date }) },
  })
  @ApiOperation({ operationId: 'listDayReservations', summary: "List a restaurant's reservations of a day" })
  @ApiParam({ name: 'restaurantId', format: 'uuid', example: '01900000-0000-7000-8000-000000000001' })
  @ApiSuccessResponse(HttpStatus.OK, listDayReservationsResponse, 'The reservations that start that day.')
  @ApiProblemResponses(400, 401, 403, 404, 422)
  public async listDay(
    @Param('restaurantId', ParseUUIDPipe) restaurantId: string,
    @Query({ schema: listDayReservationsRequest }) request: ListDayReservationsRequest,
  ): Promise<ListDayReservationsResponse> {
    const result = await this.listDayReservations.execute({ restaurantId, date: request.date });
    return toDayResponse(result);
  }

  @Post('reservations')
  @HttpCode(HttpStatus.CREATED)
  @Can(RestaurantAccessPolicy, 'book', restaurantIdParam)
  @WideEventFields({
    request: {
      schema: createReservationRequest,
      fields: (request) => ({
        customerId: request.customerId,
        partySize: request.partySize,
        reservationDate: request.date,
        reservationTime: request.time,
      }),
    },
    response: (response: CreateReservationResponse) => ({ reservationId: response.id }),
  })
  @ApiOperation({ operationId: 'createReservation', summary: 'Book a table' })
  @ApiParam({ name: 'restaurantId', format: 'uuid', example: '01900000-0000-7000-8000-000000000001' })
  @ApiSuccessResponse(HttpStatus.CREATED, createReservationResponse, 'The table is booked.')
  @ApiProblemResponses(400, 401, 403, 404, 409, 422)
  public async create(
    @Param('restaurantId', ParseUUIDPipe) restaurantId: string,
    @Body({ schema: createReservationRequest }) request: CreateReservationRequest,
    @CurrentUser() principal: Principal,
  ): Promise<CreateReservationResponse> {
    const command = this.toCommand(principal, restaurantId, request);
    const result = await this.createReservation.execute(command);
    return toResponse(result);
  }

  @Get('availability')
  @Can(RestaurantAccessPolicy, 'book', restaurantIdParam)
  @WideEventFields({
    request: {
      schema: checkAvailabilityRequest,
      fields: (request) => ({
        partySize: request.partySize,
        reservationDate: request.date,
        reservationTime: request.time,
      }),
    },
    response: (response: CheckAvailabilityResponse) => ({
      available: response.available,
      unavailableReason: response.reason,
    }),
  })
  @ApiOperation({ operationId: 'checkAvailability', summary: 'Check availability' })
  @ApiParam({ name: 'restaurantId', format: 'uuid', example: '01900000-0000-7000-8000-000000000001' })
  @ApiSuccessResponse(HttpStatus.OK, checkAvailabilityResponse, 'Whether a table is free, and why not.')
  @ApiProblemResponses(400, 401, 403, 404, 422)
  public async check(
    @Param('restaurantId', ParseUUIDPipe) restaurantId: string,
    @Query({ schema: checkAvailabilityRequest }) request: CheckAvailabilityRequest,
    @CurrentUser() principal: Principal,
  ): Promise<CheckAvailabilityResponse> {
    const query = this.toQuery(principal, restaurantId, request);
    const result = await this.checkAvailability.execute(query);
    return toAvailabilityResponse(result);
  }

  @Post('reservations/:reservationId/cancel')
  @HttpCode(HttpStatus.OK)
  @Can(RestaurantAccessPolicy, 'cancel', restaurantIdParam)
  @WideEventFields({
    response: (response: CancelReservationResponse) => ({ reservationId: response.id }),
  })
  @ApiOperation({ operationId: 'cancelReservation', summary: 'Cancel a reservation' })
  @ApiParam({ name: 'restaurantId', format: 'uuid', example: '01900000-0000-7000-8000-000000000001' })
  @ApiParam({ name: 'reservationId', format: 'uuid', example: '01900000-0000-7000-8000-000000000a01' })
  @ApiSuccessResponse(HttpStatus.OK, cancelReservationResponse, 'The reservation is cancelled.')
  @ApiProblemResponses(400, 401, 403, 404, 409, 422)
  public async cancel(
    @Param('restaurantId', ParseUUIDPipe) restaurantId: string,
    @Param('reservationId', ParseUUIDPipe) reservationId: string,
    @CurrentUser() principal: Principal,
  ): Promise<CancelReservationResponse> {
    const command: CancelReservationCommand = {
      actor: toActor(principal, restaurantId),
      restaurantId,
      reservationId,
    };
    const result = await this.cancelReservation.execute(command);
    return toCancelResponse(result);
  }

  @Patch('reservations/:reservationId')
  @HttpCode(HttpStatus.OK)
  @Can(RestaurantAccessPolicy, 'modify', restaurantIdParam)
  @WideEventFields({
    request: {
      schema: modifyReservationRequest,
      fields: (request) => ({ partySize: request.partySize, reservationTime: request.time }),
    },
    response: (response: ModifyReservationResponse) => ({ reservationId: response.id }),
  })
  @ApiOperation({ operationId: 'modifyReservation', summary: 'Modify a reservation' })
  @ApiParam({ name: 'restaurantId', format: 'uuid', example: '01900000-0000-7000-8000-000000000001' })
  @ApiParam({ name: 'reservationId', format: 'uuid', example: '01900000-0000-7000-8000-000000000a01' })
  @ApiSuccessResponse(HttpStatus.OK, modifyReservationResponse, 'The reservation is changed.')
  @ApiProblemResponses(400, 401, 403, 404, 409, 422)
  public async modify(
    @Param('restaurantId', ParseUUIDPipe) restaurantId: string,
    @Param('reservationId', ParseUUIDPipe) reservationId: string,
    @Body({ schema: modifyReservationRequest }) request: ModifyReservationRequest,
    @CurrentUser() principal: Principal,
  ): Promise<ModifyReservationResponse> {
    const command: ModifyReservationCommand = {
      actor: toActor(principal, restaurantId),
      restaurantId,
      reservationId,
      partySize: request.partySize,
      time: request.time,
    };
    const result = await this.modifyReservation.execute(command);
    return toModifyResponse(result);
  }

  @Post('reservations/:reservationId/no-show')
  @HttpCode(HttpStatus.OK)
  @Can(RestaurantAccessPolicy, 'markNoShow', restaurantIdParam)
  @WideEventFields({
    response: (response: MarkNoShowResponse) => ({ reservationId: response.id }),
  })
  @ApiOperation({ operationId: 'markNoShow', summary: 'Mark a no-show' })
  @ApiParam({ name: 'restaurantId', format: 'uuid', example: '01900000-0000-7000-8000-000000000001' })
  @ApiParam({ name: 'reservationId', format: 'uuid', example: '01900000-0000-7000-8000-000000000a01' })
  @ApiSuccessResponse(HttpStatus.OK, markNoShowResponse, 'The reservation is a no-show.')
  @ApiProblemResponses(400, 401, 403, 404, 409, 422)
  public async noShow(
    @Param('restaurantId', ParseUUIDPipe) restaurantId: string,
    @Param('reservationId', ParseUUIDPipe) reservationId: string,
  ): Promise<MarkNoShowResponse> {
    const command: MarkNoShowCommand = { restaurantId, reservationId };
    const result = await this.markNoShow.execute(command);
    return toNoShowResponse(result);
  }

  private toQuery(
    principal: Principal,
    restaurantId: string,
    request: CheckAvailabilityRequest,
  ): CheckAvailabilityQuery {
    return {
      actor: toActor(principal, restaurantId),
      restaurantId,
      partySize: request.partySize,
      date: request.date,
      time: request.time,
      zone: request.zone,
      ignoreReservationId: request.ignoreReservationId,
    };
  }

  private toCommand(
    principal: Principal,
    restaurantId: string,
    request: CreateReservationRequest,
  ): CreateReservationCommand {
    return {
      actor: toActor(principal, restaurantId),
      restaurantId,
      customerId: request.customerId,
      partySize: request.partySize,
      date: request.date,
      time: request.time,
      zone: request.zone,
    };
  }
}
