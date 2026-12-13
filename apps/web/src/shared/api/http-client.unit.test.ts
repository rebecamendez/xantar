import { afterEach, describe, expect, it, vi } from 'vitest';

import { tokenStore } from '../auth/token-store';
import { httpClient } from './http-client';
import { ApiError } from './problem';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('httpClient', () => {
  describe('given an error answer that is not JSON, such as a proxy page', () => {
    describe('when a call is made', () => {
      it('should throw an ApiError with the status of the answer', async () => {
        vi.stubGlobal('fetch', () => Promise.resolve(new Response('<html>Bad Gateway</html>', { status: 502 })));

        const error = await httpClient('/health', {}).catch((caught: unknown) => caught);

        expect(error).toBeInstanceOf(ApiError);
        expect(error).toHaveProperty('problem', { status: 502, code: undefined, errors: [] });
      });
    });
  });

  describe('given the API refuses the token', () => {
    describe('when a call is made', () => {
      it('should forget the token', async () => {
        tokenStore.getState().setToken('a.b.c');
        vi.stubGlobal('fetch', () => Promise.resolve(new Response('{"status":401}', { status: 401 })));

        await httpClient('/health', {}).catch(() => undefined);

        expect(tokenStore.getState().token).toBeNull();
      });
    });
  });

  describe('given a Problem Details answer', () => {
    describe('when a call is made', () => {
      it('should throw an ApiError with its status and code', async () => {
        const body = JSON.stringify({ status: 409, code: 'reservation.no_table_available' });
        vi.stubGlobal('fetch', () => Promise.resolve(new Response(body, { status: 409 })));

        const error = await httpClient('/health', {}).catch((caught: unknown) => caught);

        expect(error).toHaveProperty('problem', { status: 409, code: 'reservation.no_table_available', errors: [] });
      });
    });
  });
});
