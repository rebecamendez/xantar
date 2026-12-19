import { Authenticate, CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { type ExecutionContext, Injectable, UseFilters } from '@nestjs/common';
import { McpExecutionContext, Tool } from '@nestjs/mcp';

import { type Principal, toActor } from '#interfaces/auth/authentication/principal.js';
import { JwtUserProvider } from '#interfaces/auth/authentication/providers/jwt-user.provider.js';
import { ServiceAccountKeyProvider } from '#interfaces/auth/authentication/providers/service-account-key.provider.js';
import { RestaurantAccessPolicy } from '#interfaces/auth/authorization/restaurant-access.policy.js';
import { ToolErrorFilter } from '#interfaces/mcp/errors/tool-error.filter.js';
import type { CancelReservationCommand } from '#modules/reservations/application/cancel-reservation/cancel-reservation.command.js';
import { CancelReservationUseCase } from '#modules/reservations/application/cancel-reservation/cancel-reservation.use-case.js';
import type { CheckAvailabilityQuery } from '#modules/reservations/application/check-availability/check-availability.query.js';
import { CheckAvailabilityUseCase } from '#modules/reservations/application/check-availability/check-availability.use-case.js';
import { type CreateReservationCommand } from '#modules/reservations/application/create-reservation/create-reservation.command.js';
import { CreateReservationUseCase } from '#modules/reservations/application/create-reservation/create-reservation.use-case.js';
import type { MarkNoShowCommand } from '#modules/reservations/application/mark-no-show/mark-no-show.command.js';
import { MarkNoShowUseCase } from '#modules/reservations/application/mark-no-show/mark-no-show.use-case.js';
import type { ModifyReservationCommand } from '#modules/reservations/application/modify-reservation/modify-reservation.command.js';
import { ModifyReservationUseCase } from '#modules/reservations/application/modify-reservation/modify-reservation.use-case.js';
import { WideEventFields } from '#shared/infrastructure/logging/wide-event-fields.decorator.js';

import { type CancelReservationRequest, cancelReservationRequest } from './dtos/cancel-reservation.request.js';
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
import { type MarkNoShowRequest, markNoShowRequest } from './dtos/mark-no-show.request.js';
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
    private readonly cancelReservation: CancelReservationUseCase,
    private readonly modifyReservation: ModifyReservationUseCase,
    private readonly markNoShow: MarkNoShowUseCase,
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
      'Tells whether a restaurant has a free table for a party at a local date and time. ' +
      'If not, `reason` is the `code` create_reservation would refuse with. ' +
      'An invalid question is an error with a stable `code`.',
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
      unavailableReason: response.reason,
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

  @Tool({
    name: 'cancel_reservation',
    title: 'Cancel a reservation',
    description:
      'Cancels a reservation and frees its table. A customer can cancel their own up to 2 hours before it starts; ' +
      'staff, managers and service accounts, at any time. ' +
      'A refusal comes back as an error with a stable `code`, such as `reservation.too_late_to_cancel`.',
    inputSchema: cancelReservationRequest,
    outputSchema: cancelReservationResponse,
    annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: false, openWorldHint: false },
  })
  @Can(RestaurantAccessPolicy, 'cancel', restaurantIdInput)
  @WideEventFields({
    response: (response: CancelReservationResponse) => ({ reservationId: response.id }),
  })
  public async cancel(
    input: CancelReservationRequest,
    @CurrentUser() principal: Principal,
  ): Promise<CancelReservationResponse> {
    const command: CancelReservationCommand = {
      actor: toActor(principal, input.restaurantId),
      restaurantId: input.restaurantId,
      reservationId: input.reservationId,
    };
    const result = await this.cancelReservation.execute(command);
    return toCancelResponse(result);
  }

  @Tool({
    name: 'modify_reservation',
    title: 'Modify a reservation',
    description:
      'Changes the time and the party size of a reservation; the date and the zone stay, and the table is assigned again. ' +
      'A customer can modify their own up to 2 hours before it starts; staff and managers, at any time. ' +
      'If nothing fits, the reservation stays as it was. ' +
      'A refusal comes back as an error with a stable `code`, such as `reservation.no_table_available`.',
    inputSchema: modifyReservationRequest,
    outputSchema: modifyReservationResponse,
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  })
  @Can(RestaurantAccessPolicy, 'modify', restaurantIdInput)
  @WideEventFields({
    request: {
      schema: modifyReservationRequest,
      fields: (request) => ({ partySize: request.partySize, reservationTime: request.time }),
    },
    response: (response: ModifyReservationResponse) => ({ reservationId: response.id }),
  })
  public async modify(
    input: ModifyReservationRequest,
    @CurrentUser() principal: Principal,
  ): Promise<ModifyReservationResponse> {
    const command: ModifyReservationCommand = {
      actor: toActor(principal, input.restaurantId),
      restaurantId: input.restaurantId,
      reservationId: input.reservationId,
      partySize: input.partySize,
      time: input.time,
    };
    const result = await this.modifyReservation.execute(command);
    return toModifyResponse(result);
  }

  @Tool({
    name: 'mark_no_show',
    title: 'Mark a no-show',
    description:
      "Marks a confirmed reservation as a no-show, once it has started, and adds one to the customer's no-shows. " +
      'Only staff and managers of the restaurant. It cannot be undone. ' +
      'A refusal comes back as an error with a stable `code`, such as `reservation.not_started`.',
    inputSchema: markNoShowRequest,
    outputSchema: markNoShowResponse,
    annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: false, openWorldHint: false },
  })
  @Can(RestaurantAccessPolicy, 'markNoShow', restaurantIdInput)
  @WideEventFields({
    response: (response: MarkNoShowResponse) => ({ reservationId: response.id }),
  })
  public async noShow(input: MarkNoShowRequest): Promise<MarkNoShowResponse> {
    const command: MarkNoShowCommand = { restaurantId: input.restaurantId, reservationId: input.reservationId };
    const result = await this.markNoShow.execute(command);
    return toNoShowResponse(result);
  }

  private toQuery(principal: Principal, input: CheckAvailabilityRequest): CheckAvailabilityQuery {
    return {
      actor: toActor(principal, input.restaurantId),
      restaurantId: input.restaurantId,
      partySize: input.partySize,
      date: input.date,
      time: input.time,
      zone: input.zone,
      ignoreReservationId: input.ignoreReservationId,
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
