import { describe, expect, it } from 'vitest';

import { parseEnv } from './env';

describe('parseEnv', () => {
  describe('given no variable', () => {
    describe('when it is parsed', () => {
      it('should use the defaults', () => {
        expect(parseEnv({}, true)).toStrictEqual({
          apiBaseUrl: '/api',
          defaultRestaurantId: '01900000-0000-7000-8000-000000000001',
          isDev: true,
          devToken: undefined,
        });
      });
    });
  });

  describe('given a dev token', () => {
    describe('when it is parsed in development', () => {
      it('should keep it', () => {
        expect(parseEnv({ VITE_DEV_TOKEN: 'abc' }, true).devToken).toBe('abc');
      });
    });

    describe('when it is parsed in a build', () => {
      it('should drop it', () => {
        expect(parseEnv({ VITE_DEV_TOKEN: 'abc' }, false).devToken).toBeUndefined();
      });
    });
  });

  describe('given variables that are set but empty', () => {
    describe('when they are parsed', () => {
      it('should use the defaults, as if they were not set', () => {
        const env = parseEnv({ VITE_API_BASE_URL: '', VITE_DEV_TOKEN: '', VITE_SYSTEM_TEST_TOKEN: '' }, true);

        expect(env.apiBaseUrl).toBe('/api');
        expect(env.devToken).toBeUndefined();
      });
    });
  });

  describe('given a build, not development', () => {
    describe('when it has the system tests token', () => {
      it('should keep it', () => {
        expect(parseEnv({ VITE_SYSTEM_TEST_TOKEN: 'abc' }, false).devToken).toBe('abc');
      });
    });

    describe('when it has only the dev token', () => {
      it('should have no token', () => {
        expect(parseEnv({ VITE_DEV_TOKEN: 'abc' }, false).devToken).toBeUndefined();
      });
    });
  });

  describe('given a restaurant id that is not a UUID', () => {
    describe('when it is parsed', () => {
      it('should fail', () => {
        expect(() => parseEnv({ VITE_DEFAULT_RESTAURANT_ID: 'casa-xantar' }, true)).toThrow();
      });
    });
  });
});
