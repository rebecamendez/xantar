import { type ExecutionContext, SetMetadata } from '@nestjs/common';
import type { Reflector } from '@nestjs/core';

import type { LogFields } from '../../domain/log-fields.js';

const WIDE_EVENT_FIELDS = 'xantar:wide-event-fields';

type FieldsOf<Response> = (response: Response) => LogFields;

/** Declares what of the response goes into the wide event, so the handler body does not log. */
export function WideEventFields<Response>(fieldsOf: FieldsOf<Response>): MethodDecorator {
  return SetMetadata(WIDE_EVENT_FIELDS, fieldsOf);
}

export function wideEventFieldsOf(reflector: Reflector, context: ExecutionContext, response: unknown): LogFields {
  const fieldsOf = reflector.get<FieldsOf<unknown> | undefined>(WIDE_EVENT_FIELDS, context.getHandler());
  return fieldsOf ? fieldsOf(response) : {};
}
