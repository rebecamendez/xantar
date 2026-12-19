import { type DestinationStream, pino } from 'pino';

import type { AppConfig } from '#shared/config/app-config.js';

export const LOG_DESTINATION = Symbol('LOG_DESTINATION');

// Local only: one readable line per event, so the fields it already shows are hidden. A dot in a field name is escaped.
const PRETTY_OPTIONS = {
  messageFormat:
    '{msg}{if outcome} · {outcome}{end}{if http\\.request\\.method} · {http\\.request\\.method} {url\\.path}{end}' +
    '{if http\\.response\\.status_code} → {http\\.response\\.status_code}{end}{if durationMs} ({durationMs}ms){end}{if error\\.type} [{error\\.type}]{end}',
  ignore:
    'requestId,trace_id,outcome,http\\.route,http\\.request\\.method,url\\.path,http\\.response\\.status_code,durationMs,error\\.type',
};

export function createLogDestination(config: AppConfig): DestinationStream {
  return config.logPretty ? pino.transport({ target: 'pino-pretty', options: PRETTY_OPTIONS }) : pino.destination(1);
}
