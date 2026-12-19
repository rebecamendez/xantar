import { type CallHandler, type ExecutionContext, Injectable, type NestInterceptor } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { type Observable, tap } from 'rxjs';

import { TypedLogger } from '../../../shared/infrastructure/logging/typed-logger.js';
import {
  wideEventRequestFieldsOf,
  wideEventResponseFieldsOf,
} from '../../../shared/infrastructure/logging/wide-event-fields.decorator.js';

@Injectable()
export class WideEventFieldsInterceptor implements NestInterceptor {
  constructor(
    private readonly reflector: Reflector,
    private readonly log: TypedLogger,
  ) {}

  public intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() !== 'http') return next.handle();

    const { method, body, query } = context
      .switchToHttp()
      .getRequest<{ method: string; body?: unknown; query?: unknown }>();
    const input = method === 'GET' ? query : body;
    this.log.addToWideEvent(wideEventRequestFieldsOf(this.reflector, context, input));
    return next.handle().pipe(
      tap((response) => {
        this.log.addToWideEvent(wideEventResponseFieldsOf(this.reflector, context, response));
      }),
    );
  }
}
