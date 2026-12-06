import type { CallToolResult } from '@modelcontextprotocol/server';
import { Catch, type ExceptionFilter, HttpException, Logger } from '@nestjs/common';

import { DomainError } from '../../../shared/domain/domain-error.js';
import { AUTH_CODE_BY_STATUS } from '../../auth/auth-error-codes.js';

interface ToolError {
  readonly code?: string;
  readonly message: string;
}

/** Turns any error a tool throws into a result the model reads (`isError`), with our stable `code`. */
@Catch()
export class ToolErrorFilter implements ExceptionFilter {
  private readonly logger = new Logger(ToolErrorFilter.name);

  public catch(error: unknown): CallToolResult {
    const toolError = this.toToolError(error);
    return { isError: true, content: [{ type: 'text', text: JSON.stringify(toolError) }] };
  }

  private toToolError(error: unknown): ToolError {
    if (error instanceof DomainError) return { code: error.code, message: error.message };

    if (error instanceof HttpException) {
      const code = AUTH_CODE_BY_STATUS[error.getStatus()];
      return { ...(code ? { code } : {}), message: error.message };
    }

    this.logger.error(error);
    return { message: 'Internal server error' };
  }
}
