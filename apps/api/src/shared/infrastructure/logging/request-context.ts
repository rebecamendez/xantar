import { AsyncLocalStorage } from 'node:async_hooks';
import { randomBytes, randomUUID } from 'node:crypto';

import type { LogFields } from '#shared/domain/log-fields.js';

export interface RequestContext {
  readonly requestId: string;
  readonly traceId: string;
  readonly startedAt: number;
  action: string | undefined;
  written: boolean;
  readonly fields: { -readonly [Field in keyof LogFields]: LogFields[Field] };
}

interface RequestContextInit {
  readonly requestId?: string | undefined;
  readonly traceId?: string | undefined;
  readonly startedAt?: number | undefined;
}

export const requestContext = new AsyncLocalStorage<RequestContext>();

export function newRequestContext(init: RequestContextInit = {}): RequestContext {
  return {
    requestId: init.requestId ?? `req_${randomUUID().replaceAll('-', '')}`,
    traceId: init.traceId ?? randomBytes(16).toString('hex'),
    startedAt: init.startedAt ?? performance.now(),
    action: undefined,
    written: false,
    fields: {},
  };
}

/** For entry points no middleware wraps (an MCP call): the call's own object is the key. */
const contextByCall = new WeakMap<object, RequestContext>();

export function bindToCall(call: object, context: RequestContext): void {
  contextByCall.set(call, context);
}

export function contextOfCall(call: object): RequestContext | undefined {
  return contextByCall.get(call);
}
