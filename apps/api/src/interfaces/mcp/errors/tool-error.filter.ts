import type { CallToolResult } from '@modelcontextprotocol/server';
import { type ArgumentsHost, Catch, type ExceptionFilter, HttpException } from '@nestjs/common';
import { McpExecutionContext } from '@nestjs/mcp';

import { DomainError } from '../../../shared/domain/domain-error.js';
import { type LogOutcome, outcomeOfStatus } from '../../../shared/domain/log-fields.js';
import { TypedLogger } from '../../../shared/infrastructure/logging/typed-logger.js';
import { AUTH_CODE_BY_STATUS } from '../../auth/auth-error-codes.js';
import { actorFieldsOf } from '../../auth/authentication/principal.js';

interface ToolError {
  readonly code?: string;
  readonly message: string;
}

/** Turns any error a tool throws into a result the model reads (`isError`), with our stable `code`. */
@Catch()
export class ToolErrorFilter implements ExceptionFilter {
  constructor(private readonly log: TypedLogger) {}

  public catch(error: unknown, host: ArgumentsHost): CallToolResult {
    const toolError = this.toToolError(error);
    this.writeWideEvent(error, toolError, McpExecutionContext.create(host));
    return { isError: true, content: [{ type: 'text', text: JSON.stringify(toolError) }] };
  }

  private toToolError(error: unknown): ToolError {
    if (error instanceof DomainError) return { code: error.code, message: error.message };

    if (error instanceof HttpException) {
      const code = AUTH_CODE_BY_STATUS[error.getStatus()];
      return { ...(code ? { code } : {}), message: error.message };
    }

    return { message: 'Internal server error' };
  }

  private writeWideEvent(error: unknown, toolError: ToolError, call: McpExecutionContext): void {
    this.log.endCallEvent(call.getContext(), {
      outcome: outcomeOfError(error),
      fields: {
        ...actorFieldsOf(call.getRequest()),
        ...(toolError.code ? { 'error.type': toolError.code } : {}),
        ...(error instanceof DomainError ? error.logFields : {}),
        ...(isExpected(error) ? {} : { err: error }),
      },
    });
  }
}

function isExpected(error: unknown): boolean {
  return error instanceof DomainError || error instanceof HttpException;
}

function outcomeOfError(error: unknown): LogOutcome {
  if (error instanceof DomainError) return 'refused';
  return error instanceof HttpException ? outcomeOfStatus(error.getStatus()) : 'failed';
}
