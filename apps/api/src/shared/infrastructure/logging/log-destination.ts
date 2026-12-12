import { type DestinationStream, pino } from 'pino';

import type { AppConfig } from '../../config/app-config.js';

export const LOG_DESTINATION = Symbol('LOG_DESTINATION');

export function createLogDestination(config: AppConfig): DestinationStream {
  return config.logPretty ? pino.transport({ target: 'pino-pretty' }) : pino.destination(1);
}
