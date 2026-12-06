import { Authenticate, CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { type ExecutionContext, Injectable, UseFilters } from '@nestjs/common';
import { McpExecutionContext, Tool } from '@nestjs/mcp';
import * as z from 'zod';

import {
  type CreateReservationCommand,
  type CreateReservationResult,
  RESERVATION_STATUSES,
  TABLE_ZONES,
} from '../../../modules/reservations/application/create-reservation/create-reservation.command.js';
import { CreateReservationUseCase } from '../../../modules/reservations/application/create-reservation/create-reservation.use-case.js';
import { LOCAL_DATE_PATTERN, LOCAL_TIME_PATTERN, toLocal } from '../../../shared/domain/local-date-time.js';
import { type Principal, toActor } from '../../auth/authentication/principal.js';
import { JwtUserProvider } from '../../auth/authentication/providers/jwt-user.provider.js';
import { ServiceAccountKeyProvider } from '../../auth/authentication/providers/service-account-key.provider.js';
import { RestaurantAccessPolicy } from '../../auth/authorization/restaurant-access.policy.js';
import { ToolErrorFilter } from '../tool-error.filter.js';

const createReservationInput = z.object({
  restaurantId: z.uuid().describe('The restaurant to book at.'),
  customerId: z.uuid().describe('The customer the table is for.'),
  partySize: z.int().min(1).describe('How many people.'),
  date: z.string().regex(LOCAL_DATE_PATTERN).describe("Local date, YYYY-MM-DD, in the restaurant's time zone."),
  time: z.string().regex(LOCAL_TIME_PATTERN).describe("Local time, HH:mm, in the restaurant's time zone."),
  zone: z.enum(TABLE_ZONES).optional().describe('Only book in this zone.'),
});
type CreateReservationInput = z.infer<typeof createReservationInput>;

const createReservationOutput = z.object({
  id: z.uuid(),
  tableCode: z.string(),
  status: z.enum(RESERVATION_STATUSES),
  date: z.string().describe("Local date, in the restaurant's time zone."),
  time: z.string().describe("Local time, in the restaurant's time zone."),
  timeZone: z.string().describe("The restaurant's IANA time zone."),
  startsAt: z.string().describe('UTC, RFC 3339.'),
  endsAt: z.string().describe('UTC, RFC 3339.'),
});
type CreateReservationOutput = z.infer<typeof createReservationOutput>;

function toOutput(result: CreateReservationResult): CreateReservationOutput {
  return {
    id: result.reservationId,
    tableCode: result.tableCode,
    status: result.status,
    ...toLocal(result.startsAt, result.timeZone),
    timeZone: result.timeZone,
    startsAt: result.startsAt.toString(),
    endsAt: result.endsAt.toString(),
  };
}

function restaurantIdInput(context: ExecutionContext): [string] {
  return [McpExecutionContext.create(context).getInput<CreateReservationInput>().restaurantId];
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
    inputSchema: createReservationInput,
    outputSchema: createReservationOutput,
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
  })
  @Can(RestaurantAccessPolicy, 'book', restaurantIdInput)
  public async create(
    input: CreateReservationInput,
    @CurrentUser() principal: Principal,
  ): Promise<CreateReservationOutput> {
    const command = this.toCommand(principal, input);
    const result = await this.createReservation.execute(command);
    return toOutput(result);
  }

  private toCommand(principal: Principal, input: CreateReservationInput): CreateReservationCommand {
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
