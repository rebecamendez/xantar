import { applyDecorators, type HttpStatus, SetMetadata } from '@nestjs/common';
import { ApiResponse } from '@nestjs/swagger';
import type * as z from 'zod';

import { RESPONSE_SCHEMA } from './response-validation.interceptor.js';

/** Documents the success response and, unless RESPONSE_VALIDATION_ENABLED=false, validates it before it is sent. */
export function ApiSuccessResponse(status: HttpStatus, schema: z.ZodType, description: string): MethodDecorator {
  return applyDecorators(
    ApiResponse({ status, standardSchema: schema, description }),
    SetMetadata(RESPONSE_SCHEMA, schema),
  );
}
