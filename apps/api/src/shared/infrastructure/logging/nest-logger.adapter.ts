import { Injectable, type LoggerService } from '@nestjs/common';

import { TypedLogger } from './typed-logger.js';

@Injectable()
export class NestLoggerAdapter implements LoggerService {
  constructor(private readonly logger: TypedLogger) {}

  public log(message: unknown): void {
    this.logger.info(textOf(message));
  }

  public warn(message: unknown): void {
    this.logger.warn(textOf(message));
  }

  public error(message: unknown): void {
    this.logger.error(textOf(message), message instanceof Error ? { err: message } : {});
  }

  public debug(message: unknown): void {
    this.logger.debug(textOf(message));
  }

  public verbose(message: unknown): void {
    this.logger.debug(textOf(message));
  }
}

function textOf(message: unknown): string {
  if (typeof message === 'string') return message;
  return message instanceof Error ? message.message : JSON.stringify(message);
}
