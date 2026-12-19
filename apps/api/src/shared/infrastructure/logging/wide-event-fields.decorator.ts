import { type ExecutionContext, SetMetadata } from '@nestjs/common';
import type { Reflector } from '@nestjs/core';
import type * as z from 'zod';

import type { LogFields } from '../../domain/log-fields.js';

const WIDE_EVENT_FIELDS = 'xantar:wide-event-fields';

interface WideEventFieldsConfig<Request, Response> {
  /** The body, or the query of a GET. Parsed with the schema first, so invalid input adds nothing; added whatever the outcome. */
  readonly request?: { readonly schema: z.ZodType<Request>; readonly fields: (request: Request) => LogFields };
  /** Added only when the call succeeds. */
  readonly response?: (response: Response) => LogFields;
}

/** Declares what of the request and the response goes into the wide event, so the handler body does not log. */
export function WideEventFields<Request, Response>(config: WideEventFieldsConfig<Request, Response>): MethodDecorator {
  return SetMetadata(WIDE_EVENT_FIELDS, config);
}

type AnyConfig = WideEventFieldsConfig<unknown, unknown>;

function configOf(reflector: Reflector, context: ExecutionContext): AnyConfig | undefined {
  return reflector.get<AnyConfig | undefined>(WIDE_EVENT_FIELDS, context.getHandler());
}

export function wideEventRequestFieldsOf(reflector: Reflector, context: ExecutionContext, input: unknown): LogFields {
  const request = configOf(reflector, context)?.request;
  const parsed = request?.schema.safeParse(input);
  return request && parsed?.success ? request.fields(parsed.data) : {};
}

export function wideEventResponseFieldsOf(
  reflector: Reflector,
  context: ExecutionContext,
  response: unknown,
): LogFields {
  return configOf(reflector, context)?.response?.(response) ?? {};
}
