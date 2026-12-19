import { STATUS_CODES } from 'node:http';

import { type ArgumentsHost, Catch, type ExceptionFilter, HttpException, HttpStatus } from '@nestjs/common';
import type { Response } from 'express';

import { AUTH_CODE_BY_STATUS } from '#interfaces/auth/auth-error-codes.js';
import { DomainError, type DomainErrorKind } from '#shared/domain/domain-error.js';
import { TypedLogger } from '#shared/infrastructure/logging/typed-logger.js';

import type { ProblemDetailsResponse } from './problem-details.response.js';

const STATUS_BY_KIND: Record<DomainErrorKind, number> = {
  not_found: HttpStatus.NOT_FOUND,
  conflict: HttpStatus.CONFLICT,
  rule_violation: HttpStatus.UNPROCESSABLE_ENTITY,
  forbidden: HttpStatus.FORBIDDEN,
  invalid_input: HttpStatus.BAD_REQUEST,
};

@Catch()
export class ProblemDetailsFilter implements ExceptionFilter {
  constructor(private readonly log: TypedLogger) {}

  public catch(error: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const problem = this.toProblem(error);
    response.status(problem.status).type('application/problem+json').json(problem);
  }

  private toProblem(error: unknown): ProblemDetailsResponse {
    if (error instanceof DomainError) {
      const status = STATUS_BY_KIND[error.kind];
      this.log.addToWideEvent({ 'error.type': error.code, ...error.logFields });
      return {
        type: `urn:xantar:problem:${error.code}`,
        title: titleOf(status),
        status,
        detail: error.message,
        code: error.code,
      };
    }

    if (error instanceof HttpException) {
      const status = error.getStatus();
      const body = error.getResponse();
      const messages = typeof body === 'object' && 'message' in body ? body.message : undefined;
      const code = AUTH_CODE_BY_STATUS[status];
      const type = code ?? (Array.isArray(messages) ? 'validation' : undefined);
      if (type) this.log.addToWideEvent({ 'error.type': type });
      return {
        type: code ? `urn:xantar:problem:${code}` : 'about:blank',
        title: titleOf(status),
        status,
        ...(Array.isArray(messages) ? { errors: messages.map(String) } : { detail: error.message }),
        ...(code ? { code } : {}),
      };
    }

    this.log.addToWideEvent({ err: error });
    return { type: 'about:blank', title: titleOf(500), status: 500 };
  }
}

function titleOf(status: number): string {
  return STATUS_CODES[status] ?? 'Error';
}
