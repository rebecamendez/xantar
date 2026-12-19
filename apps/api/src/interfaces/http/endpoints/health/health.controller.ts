import { Public } from '@nestjs/authentication';
import { Controller, Get, HttpStatus } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { ApiSuccessResponse } from '#interfaces/http/responses/success-response.decorator.js';

import { type HealthResponse, healthResponse } from './dtos/health.response.js';

/** Liveness probe. Operational, so the one controller that calls no use case. */
@ApiTags('health')
@Public()
@Controller('health')
export class HealthController {
  @Get()
  @ApiOperation({ operationId: 'checkHealth', summary: 'Health check' })
  @ApiSuccessResponse(HttpStatus.OK, healthResponse, 'The API is up.')
  public check(): HealthResponse {
    return { status: 'ok' };
  }
}
