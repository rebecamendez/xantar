import { describe, expect, it } from 'vitest';

import { AppConfig } from '#shared/config/app-config.js';
import { TestLogs } from '#test/support/logs.js';

import { newRequestContext, requestContext } from './request-context.js';
import { TypedLogger } from './typed-logger.js';

const ENV = { DATABASE_URL: 'postgresql://x:x@localhost:1/x', JWT_SECRET: 'a'.repeat(32) };

function loggerAt(level: string): { log: TypedLogger; logs: TestLogs } {
  const logs = new TestLogs();
  return { log: new TypedLogger(new AppConfig({ ...ENV, LOG_LEVEL: level }), logs), logs };
}

describe('TypedLogger', () => {
  describe('given a request context', () => {
    describe('when it logs a line inside the request', () => {
      it('should take the message first, keep the data in fields and add requestId and trace_id', () => {
        const { log, logs } = loggerAt('debug');
        const context = newRequestContext({ requestId: 'req_abc', traceId: '4bf92f3577b34da6a3ce929d0e0e4736' });

        requestContext.run(context, () => {
          log.info('Reservation created', { reservationId: 'res_456' });
        });

        expect(logs.lines()).toMatchObject([
          {
            level: 'info',
            msg: 'Reservation created',
            reservationId: 'res_456',
            requestId: 'req_abc',
            trace_id: '4bf92f3577b34da6a3ce929d0e0e4736',
          },
        ]);
      });
    });
  });

  describe('given an error with a message and extra properties', () => {
    describe('when it logs it as err', () => {
      it('should write only its type and its stack frames', () => {
        const { log, logs } = loggerAt('debug');
        const error = Object.assign(new TypeError('email ana@example.com is taken'), {
          meta: { email: 'ana@example.com' },
        });

        log.error('Book a table', { err: error });

        const [line] = logs.lines();
        expect(line?.['err']).toStrictEqual({
          type: 'TypeError',
          stack: expect.stringContaining('at ') as unknown,
        });
        expect(JSON.stringify(line)).not.toContain('ana@example.com');
      });
    });
  });

  describe('given LOG_LEVEL=info', () => {
    describe('when it logs at debug', () => {
      it('should write nothing', () => {
        const { log, logs } = loggerAt('info');

        log.debug('Request received');

        expect(logs.lines()).toStrictEqual([]);
      });
    });
  });

  describe('given a wide event with fields added along the request', () => {
    describe.each([
      { outcome: 'ok', level: 'info' },
      { outcome: 'refused', level: 'warn' },
      { outcome: 'failed', level: 'error' },
    ] as const)('when the request ends as $outcome', ({ outcome, level }) => {
      it(`should write it once, at ${level}, named after the action`, () => {
        const { log, logs } = loggerAt('debug');
        const context = newRequestContext({ requestId: 'req_abc' });

        requestContext.run(context, () => {
          log.nameWideEvent('Book a table');
          log.addToWideEvent({ reservationId: 'res_456' });
        });
        log.writeWideEvent(context, { outcome, fields: { actorKind: 'user', actorId: 'usr_123' } });
        log.writeWideEvent(context, { outcome });

        expect(logs.lines()).toMatchObject([
          {
            level,
            msg: 'Book a table',
            outcome,
            actorKind: 'user',
            actorId: 'usr_123',
            reservationId: 'res_456',
            requestId: 'req_abc',
          },
        ]);
        expect(logs.lines()).toHaveLength(1);
        expect(logs.lines()[0]?.['durationMs']).toBeTypeOf('number');
      });
    });
  });
});
