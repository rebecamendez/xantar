import { type CallHandler, type ExecutionContext, Injectable, type NestInterceptor } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { type Observable, tap } from 'rxjs';

import { TypedLogger } from '../../../shared/infrastructure/logging/typed-logger.js';
import { wideEventFieldsOf } from '../../../shared/infrastructure/logging/wide-event-fields.decorator.js';

@Injectable()
export class WideEventFieldsInterceptor implements NestInterceptor {
  constructor(
    private readonly reflector: Reflector,
    private readonly log: TypedLogger,
  ) {}

  public intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() !== 'http') return next.handle();

    return next.handle().pipe(
      tap((response) => {
        this.log.addToWideEvent(wideEventFieldsOf(this.reflector, context, response));
      }),
    );
  }
}
