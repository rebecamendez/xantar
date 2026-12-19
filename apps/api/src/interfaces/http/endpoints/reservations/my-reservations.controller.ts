import { Authenticate, CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { Controller, Get, HttpStatus, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import type { Principal } from '#interfaces/auth/authentication/principal.js';
import { JwtUserProvider } from '#interfaces/auth/authentication/providers/jwt-user.provider.js';
import { MyReservationsPolicy } from '#interfaces/auth/authorization/my-reservations.policy.js';
import { ApiProblemResponses } from '#interfaces/http/errors/problem-responses.decorator.js';
import { ApiSuccessResponse } from '#interfaces/http/responses/success-response.decorator.js';
import { ListMyReservationsUseCase } from '#modules/reservations/application/list-my-reservations/list-my-reservations.use-case.js';

import { type ListMyReservationsRequest, listMyReservationsRequest } from './dtos/list-my-reservations.request.js';
import {
  type ListMyReservationsResponse,
  listMyReservationsResponse,
  toResponse,
} from './dtos/list-my-reservations.response.js';

@ApiTags('reservations')
@ApiBearerAuth()
@Authenticate({ providers: [JwtUserProvider] })
@Controller('reservations')
export class MyReservationsController {
  constructor(private readonly listMyReservations: ListMyReservationsUseCase) {}

  @Get()
  @Can(MyReservationsPolicy, 'list')
  @ApiOperation({ operationId: 'listMyReservations', summary: "List the customer's reservations" })
  @ApiSuccessResponse(
    HttpStatus.OK,
    listMyReservationsResponse,
    'A page of their own reservations, in every restaurant.',
  )
  @ApiProblemResponses(400, 401, 403)
  public async list(
    @CurrentUser() principal: Principal,
    @Query({ schema: listMyReservationsRequest }) request: ListMyReservationsRequest,
  ): Promise<ListMyReservationsResponse> {
    const customerId = principal.kind === 'user' ? (principal.customerId ?? '') : '';
    const result = await this.listMyReservations.execute({
      customerId,
      when: request.when,
      limit: request.limit,
      cursor: request.cursor ?? null,
    });
    return toResponse(result);
  }
}
