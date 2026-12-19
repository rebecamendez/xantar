import { Authenticate, CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { type ExecutionContext, Injectable, UseFilters } from '@nestjs/common';
import { McpExecutionContext, Tool } from '@nestjs/mcp';

import type { CheckAvailabilityQuery } from '../../../../modules/reservations/application/check-availability/check-availability.query.js';
import { CheckAvailabilityUseCase } from '../../../../modules/reservations/application/check-availability/check-availability.use-case.js';
import { type CreateReservationCommand } from '../../../../modules/reservations/application/create-reservation/create-reservation.command.js';
import { CreateReservationUseCase } from '../../../../modules/reservations/application/create-reservation/create-reservation.use-case.js';
import { WideEventFields } from '../../../../shared/infrastructure/logging/wide-event-fields.decorator.js';
import { type Principal, toActor } from '../../../auth/authentication/principal.js';
import { JwtUserProvider } from '../../../auth/authentication/providers/jwt-user.provider.js';
import { ServiceAccountKeyProvider } from '../../../auth/authentication/providers/service-account-key.provider.js';
import { RestaurantAccessPolicy } from '../../../auth/authorization/restaurant-access.policy.js';
import { ToolErrorFilter } from '../../errors/tool-error.filter.js';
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

function restaurantIdInput(context: ExecutionContext): [string] {
  return [McpExecutionContext.create(context).getInput<{ restaurantId: string }>().restaurantId];
}

@Authenticate({ providers: [JwtUserProvider, ServiceAccountKeyProvider] })
@UseFilters(ToolErrorFilter)
@Injectable()
export class ReservationsTool {
  constructor(
    private readonly createReservation: CreateReservationUseCase,
    private readonly checkAvailability: CheckAvailabilityUseCase,
  ) {}

  @Tool({
    name: 'create_reservation',
    title: 'Book a table',
    description:
      'Books a table for a customer at a restaurant, on a date and time in its local time zone. ' +
      'Picks the smallest free table that fits the party, confirmed straight away. ' +
      'A refusal comes back as an error with a stable `code`, such as `reservation.no_table_available`.',
    inputSchema: createReservationRequest,
    outputSchema: createReservationResponse,
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
  })
  @Can(RestaurantAccessPolicy, 'book', restaurantIdInput)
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
  public async create(
    input: CreateReservationRequest,
    @CurrentUser() principal: Principal,
  ): Promise<CreateReservationResponse> {
    const command = this.toCommand(principal, input);
    const result = await this.createReservation.execute(command);
    return toResponse(result);
  }

  @Tool({
    name: 'check_availability',
    title: 'Check availability',
    description:
      'Tells whether a restaurant has a free table for a party on a date and time in its local time zone. ' +
      'Answers `available`, and when it is not, the `reason`, such as `reservation.outside_open_shift`: ' +
      'the same `code` create_reservation would refuse with. ' +
      'An invalid question comes back as an error with a stable `code`, such as `reservation.invalid_time`.',
    inputSchema: checkAvailabilityRequest,
    outputSchema: checkAvailabilityResponse,
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  })
  @Can(RestaurantAccessPolicy, 'book', restaurantIdInput)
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
      ...(response.reason && { unavailableReason: response.reason }),
    }),
  })
  public async check(
    input: CheckAvailabilityRequest,
    @CurrentUser() principal: Principal,
  ): Promise<CheckAvailabilityResponse> {
    const query = this.toQuery(principal, input);
    const result = await this.checkAvailability.execute(query);
    return toAvailabilityResponse(result);
  }

  private toQuery(principal: Principal, input: CheckAvailabilityRequest): CheckAvailabilityQuery {
    return {
      actor: toActor(principal, input.restaurantId),
      restaurantId: input.restaurantId,
      partySize: input.partySize,
      date: input.date,
      time: input.time,
      zone: input.zone,
    };
  }

  private toCommand(principal: Principal, input: CreateReservationRequest): CreateReservationCommand {
    return {
      actor: toActor(principal, input.restaurantId),
      restaurantId: input.restaurantId,
      customerId: input.customerId,
      partySize: input.partySize,
      date: input.date,
      time: input.time,
      zone: input.zone,
    };
  }
}
