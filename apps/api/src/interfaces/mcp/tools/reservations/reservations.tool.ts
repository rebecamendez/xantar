import { Authenticate, CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { type ExecutionContext, Injectable, UseFilters } from '@nestjs/common';
import { McpExecutionContext, Tool } from '@nestjs/mcp';

import { type CreateReservationCommand } from '../../../../modules/reservations/application/create-reservation/create-reservation.command.js';
import { CreateReservationUseCase } from '../../../../modules/reservations/application/create-reservation/create-reservation.use-case.js';
import { WideEventFields } from '../../../../shared/infrastructure/logging/wide-event-fields.decorator.js';
import { type Principal, toActor } from '../../../auth/authentication/principal.js';
import { JwtUserProvider } from '../../../auth/authentication/providers/jwt-user.provider.js';
import { ServiceAccountKeyProvider } from '../../../auth/authentication/providers/service-account-key.provider.js';
import { RestaurantAccessPolicy } from '../../../auth/authorization/restaurant-access.policy.js';
import { ToolErrorFilter } from '../../errors/tool-error.filter.js';
import { type CreateReservationRequest, createReservationRequest } from './dtos/create-reservation.request.js';
import {
  type CreateReservationResponse,
  createReservationResponse,
  toResponse,
} from './dtos/create-reservation.response.js';

function restaurantIdInput(context: ExecutionContext): [string] {
  return [McpExecutionContext.create(context).getInput<CreateReservationRequest>().restaurantId];
}

@Authenticate({ providers: [JwtUserProvider, ServiceAccountKeyProvider] })
@UseFilters(ToolErrorFilter)
@Injectable()
export class ReservationsTool {
  constructor(private readonly createReservation: CreateReservationUseCase) {}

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
