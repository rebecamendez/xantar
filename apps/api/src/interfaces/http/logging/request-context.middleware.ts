import { Injectable, type NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';

import { outcomeOfStatus } from '../../../shared/domain/log-fields.js';
import {
  newRequestContext,
  type RequestContext,
  requestContext,
} from '../../../shared/infrastructure/logging/request-context.js';
import { TypedLogger } from '../../../shared/infrastructure/logging/typed-logger.js';
import { actorFieldsOf } from '../../auth/authentication/principal.js';

const REQUEST_ID = /^[\w.-]{1,64}$/;
// W3C Trace Context: version-traceId-parentId-flags.
const TRACEPARENT = /^[0-9a-f]{2}-([0-9a-f]{32})-[0-9a-f]{16}-[0-9a-f]{2}$/;

@Injectable()
export class RequestContextMiddleware implements NestMiddleware {
  constructor(private readonly log: TypedLogger) {}

  public use(request: Request, response: Response, next: NextFunction): void {
    const context = newRequestContext({
      requestId: matching(request.header('x-request-id'), REQUEST_ID),
      traceId: TRACEPARENT.exec(request.header('traceparent') ?? '')?.[1],
    });

    requestContext.run(context, () => {
      this.log.debug('Request received', { 'http.request.method': request.method, 'url.path': pathOf(request) });
      response.once('close', () => {
        this.writeWideEvent(context, request, response);
      });
      next();
    });
  }

  private writeWideEvent(context: RequestContext, request: Request, response: Response): void {
    const route = routeOf(request);
    const status = response.statusCode;
    // A route nothing named is the MCP transport: each tool call writes its own event, so only its refusals land here.
    if (!context.action && route !== undefined && status < 400) return;

    context.action ??= route === undefined ? 'Route not found' : 'MCP request';
    this.log.writeWideEvent(context, {
      outcome: outcomeOfStatus(status),
      fields: {
        ...actorFieldsOf(request),
        'http.request.method': request.method,
        ...(route === undefined ? {} : { 'http.route': route }),
        'http.response.status_code': status,
        'url.path': pathOf(request),
      },
    });
  }
}

function matching(value: string | undefined, pattern: RegExp): string | undefined {
  return value !== undefined && pattern.test(value) ? value : undefined;
}

/** The path as the client sent it, without the query string, which may carry personal data. */
function pathOf(request: Request): string {
  return request.originalUrl.split('?')[0] ?? '';
}

function routeOf(request: Request): string | undefined {
  const route: unknown = request.route;
  if (typeof route !== 'object' || route === null || !('path' in route)) return undefined;
  return typeof route.path === 'string' ? route.path : undefined;
}
