import { describe, expect, it } from 'vitest';

import { newServiceAccountKey } from '#test/support/credentials.js';

import { AppConfig } from './app-config.js';

const ENV = { DATABASE_URL: 'postgresql://x:x@localhost:1/x', JWT_SECRET: 'a'.repeat(32) };

function configWithKeys(keys: string): AppConfig {
  return new AppConfig({ ...ENV, SERVICE_ACCOUNT_KEYS: keys });
}

describe('AppConfig', () => {
  describe('given service account keys', () => {
    describe('when each entry is what pnpm dev:api-key prints', () => {
      it('should load them', () => {
        const { id, hash } = newServiceAccountKey();

        expect(configWithKeys(`${id}:${hash}:voice-agent`).serviceAccountKeys).toStrictEqual([
          { id, hash, name: 'voice-agent' },
        ]);
      });
    });

    describe('when an entry holds the secret key instead of its hash', () => {
      it('should refuse to start', () => {
        const { id, key } = newServiceAccountKey();

        expect(() => configWithKeys(`${id}:${key}:voice-agent`)).toThrow();
      });
    });

    describe('when an entry holds a cut-off hash', () => {
      it('should refuse to start', () => {
        const { id, hash } = newServiceAccountKey();

        expect(() => configWithKeys(`${id}:${hash.slice(0, -1)}:voice-agent`)).toThrow();
      });
    });

    describe('when two entries share an id', () => {
      it('should refuse to start', () => {
        const { id, hash } = newServiceAccountKey();

        expect(() => configWithKeys(`${id}:${hash}:voice-agent;${id}:${hash}:chat-agent`)).toThrow(
          'Each service account key id must be unique',
        );
      });
    });
  });
});
