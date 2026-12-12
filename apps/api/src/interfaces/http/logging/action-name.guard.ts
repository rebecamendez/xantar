import { type CanActivate, type ExecutionContext, Injectable } from '@nestjs/common';
import { DECORATORS } from '@nestjs/swagger';

import { TypedLogger } from '../../../shared/infrastructure/logging/typed-logger.js';

/** A guard, not an interceptor, so a request refused before the handler is named too. */
@Injectable()
export class ActionNameGuard implements CanActivate {
  constructor(private readonly log: TypedLogger) {}

  public canActivate(context: ExecutionContext): boolean {
    if (context.getType() !== 'http') return true;

    const operation: unknown = Reflect.getMetadata(DECORATORS.API_OPERATION, context.getHandler());
    if (typeof operation === 'object' && operation !== null && 'summary' in operation) {
      if (typeof operation.summary === 'string') this.log.nameWideEvent(operation.summary);
    }
    return true;
  }
}
