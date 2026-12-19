import { describe, expect, it } from 'vitest';

import { InvalidCursorError } from './page.errors.js';
import { decodeCursor, encodeCursor } from './page.js';

const ID = '01900000-0000-7000-8000-000000003000';
const START = Temporal.Instant.from('2030-06-15T19:00:00Z');

function cursorOf(payload: unknown): string {
  return Buffer.from(JSON.stringify(payload)).toString('base64url');
}

describe('page cursor', () => {
  describe('given a cursor that was encoded', () => {
    describe('when it is decoded', () => {
      it('should give back the start and the id', () => {
        expect(decodeCursor(encodeCursor({ start: START, id: ID }))).toStrictEqual({ start: START, id: ID });
      });
    });
  });

  describe('given something that is not a cursor', () => {
    describe.each([
      ['text that is not JSON', Buffer.from('nope').toString('base64url')],
      ['a JSON without its keys', cursorOf({})],
      ['an id that is not a UUID', cursorOf({ s: START.toString(), i: 'not-a-uuid' })],
      ['a start that is not an instant', cursorOf({ s: 'yesterday', i: ID })],
      ['a start that is not text', cursorOf({ s: 42, i: ID })],
    ])('when it is decoded: %s', (_name, raw) => {
      it('should refuse it with pagination.invalid_cursor', () => {
        expect(() => decodeCursor(raw)).toThrow(InvalidCursorError);
        expect(new InvalidCursorError().code).toBe('pagination.invalid_cursor');
      });
    });
  });
});
