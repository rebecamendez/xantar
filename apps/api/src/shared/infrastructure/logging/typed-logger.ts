import { Inject, Injectable } from '@nestjs/common';
import { type DestinationStream, type Logger as PinoLogger, pino } from 'pino';

import { AppConfig } from '#shared/config/app-config.js';
import { DebugLogger } from '#shared/domain/debug-logger.js';
import type { LogFields, LogOutcome } from '#shared/domain/log-fields.js';

import { LOG_DESTINATION } from './log-destination.js';
import {
  bindToCall,
  contextOfCall,
  newRequestContext,
  type RequestContext,
  requestContext,
} from './request-context.js';

type Level = 'debug' | 'info' | 'warn' | 'error';

// A safety net: the fields are closed, so nothing personal should reach these paths anyway.
const REDACTED_PATHS = [
  'authorization',
  'cookie',
  'password',
  'email',
  'phone',
  '*.authorization',
  '*.cookie',
  '*.password',
];

/** The type and the frames, never the message or other properties: they can carry values a caller sent. */
function serializeError(error: unknown): { type: string; stack?: string } {
  if (!(error instanceof Error)) return { type: typeof error };

  // `stack` starts with the message, which can span several lines, so keep only the frames.
  const frames = (error.stack ?? '').split('\n').filter((line) => line.trimStart().startsWith('at '));
  return { type: error.name, ...(frames.length === 0 ? {} : { stack: frames.join('\n') }) };
}

const LEVEL_BY_OUTCOME: Record<LogOutcome, Level> = { ok: 'info', refused: 'warn', failed: 'error' };

export interface WideEventEnd {
  readonly outcome: LogOutcome;
  readonly fields?: LogFields;
}

@Injectable()
export class TypedLogger implements DebugLogger {
  private readonly pino: PinoLogger;

  constructor(config: AppConfig, @Inject(LOG_DESTINATION) destination: DestinationStream) {
    this.pino = pino(
      {
        level: config.logLevel,
        base: null,
        timestamp: pino.stdTimeFunctions.isoTime,
        formatters: { level: (label) => ({ level: label }) },
        serializers: { err: serializeError },
        redact: { paths: REDACTED_PATHS, censor: '[Redacted]' },
        mixin: () => {
          const context = requestContext.getStore();
          return context ? { requestId: context.requestId, trace_id: context.traceId } : {};
        },
      },
      destination,
    );
  }

  public debug(message: string, fields: LogFields = {}): void {
    this.pino.debug(fields, message);
  }

  public info(message: string, fields: LogFields = {}): void {
    this.pino.info(fields, message);
  }

  public warn(message: string, fields: LogFields = {}): void {
    this.pino.warn(fields, message);
  }

  public error(message: string, fields: LogFields = {}): void {
    this.pino.error(fields, message);
  }

  public addToWideEvent(fields: LogFields): void {
    const context = requestContext.getStore();
    if (context) Object.assign(context.fields, fields);
  }

  public nameWideEvent(action: string): void {
    const context = requestContext.getStore();
    if (context) context.action = action;
  }

  /** Writes once: later calls for the same context do nothing. */
  public writeWideEvent(context: RequestContext, end: WideEventEnd): void {
    if (context.written) return;
    context.written = true;

    const fields = {
      ...context.fields,
      ...end.fields,
      outcome: end.outcome,
      durationMs: Math.round(performance.now() - context.startedAt),
      requestId: context.requestId,
      trace_id: context.traceId,
    };
    this.pino[LEVEL_BY_OUTCOME[end.outcome]](fields, context.action ?? 'Unnamed request');
  }

  /** For a call no middleware wraps (an MCP tool call), inside the request it arrived in if any. */
  public beginCallEvent(call: object, action: string | undefined, fields: LogFields): void {
    const parent = requestContext.getStore();
    const context = newRequestContext({
      requestId: parent?.requestId,
      traceId: parent?.traceId,
      startedAt: parent?.startedAt,
    });
    context.action = action;
    Object.assign(context.fields, fields);
    bindToCall(call, context);
  }

  public runInCallEvent<T>(call: object, run: () => T): T {
    const context = contextOfCall(call);
    return context ? requestContext.run(context, run) : run();
  }

  public endCallEvent(call: object, end: WideEventEnd): void {
    const context = contextOfCall(call);
    if (context) this.writeWideEvent(context, end);
  }
}
