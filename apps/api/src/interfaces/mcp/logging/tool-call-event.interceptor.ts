import { type CallHandler, type ExecutionContext, Injectable, type NestInterceptor } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { McpExecutionContext } from '@nestjs/mcp';
import { Observable, tap } from 'rxjs';

import { TypedLogger } from '../../../shared/infrastructure/logging/typed-logger.js';
import {
  wideEventRequestFieldsOf,
  wideEventResponseFieldsOf,
} from '../../../shared/infrastructure/logging/wide-event-fields.decorator.js';
import { actorFieldsOf } from '../../auth/authentication/principal.js';

@Injectable()
export class ToolCallEventInterceptor implements NestInterceptor {
  constructor(
    private readonly reflector: Reflector,
    private readonly log: TypedLogger,
  ) {}

  public intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType<string>() !== 'mcp') return next.handle();

    const call = McpExecutionContext.create(context);
    return new Observable((subscriber) =>
      this.log.runInCallEvent(call.getContext(), () => {
        this.log.addToWideEvent(wideEventRequestFieldsOf(this.reflector, context, call.getInput()));
        return next
          .handle()
          .pipe(
            tap((response) => {
              this.log.endCallEvent(call.getContext(), {
                outcome: 'ok',
                fields: {
                  ...actorFieldsOf(call.getRequest()),
                  ...wideEventResponseFieldsOf(this.reflector, context, response),
                },
              });
            }),
          )
          .subscribe(subscriber);
      }),
    );
  }
}
