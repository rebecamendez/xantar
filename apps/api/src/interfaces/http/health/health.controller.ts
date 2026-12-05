import { Public } from '@nestjs/authentication';
import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

/** Liveness probe. Operational, so the one controller that calls no use case. */
@ApiTags('health')
@Public()
@Controller('health')
export class HealthController {
  @Get()
  @ApiOperation({ summary: 'Health check' })
  @ApiOkResponse({ description: 'The API is up.', schema: { example: { status: 'ok' } } })
  public check(): { status: 'ok' } {
    return { status: 'ok' };
  }
}
