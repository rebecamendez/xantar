import { type CallHandler, type ExecutionContext, Injectable, type NestInterceptor } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { map, type Observable } from 'rxjs';
import type * as z from 'zod';

import { AppConfig } from '../../../shared/config/app-config.js';

export const RESPONSE_SCHEMA = 'xantar:response-schema';

/** Checks a handler's response against the schema `@ApiSuccessResponse` attached, and drops undeclared fields. */
@Injectable()
export class ResponseValidationInterceptor implements NestInterceptor {
  constructor(
    private readonly reflector: Reflector,
    private readonly config: AppConfig,
  ) {}

  public intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const schema = this.reflector.get<z.ZodType | undefined>(RESPONSE_SCHEMA, context.getHandler());
    if (!schema || !this.config.responseValidationEnabled) return next.handle();

    return next.handle().pipe(
      map((body: unknown) => {
        const result = schema.safeParse(body);
        if (result.success) return result.data;
        const handler = `${context.getClass().name}.${context.getHandler().name}`;
        throw new Error(`${handler} answered outside its response schema: ${describeIssues(result.error.issues)}`);
      }),
    );
  }
}

function describeIssues(issues: readonly z.core.$ZodIssue[]): string {
  return issues.map((issue) => `${issue.path.map(String).join('.') || '(root)'}: ${issue.message}`).join('; ');
}
