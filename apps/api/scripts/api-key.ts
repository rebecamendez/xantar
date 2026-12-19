/**
 * Creates a service account API key.
 *
 *   pnpm dev:api-key voice-agent
 *
 * Prints the key (give it to the client, once) and the SERVICE_ACCOUNT_KEYS entry (store only that).
 */
import { ApiKeyProvider } from '@nestjs/authentication';

const name = process.argv[2];
if (!name || !/^[a-z0-9-]+$/.test(name))
  throw new Error('Usage: pnpm dev:api-key <name>, e.g. pnpm dev:api-key voice-agent');

class ApiKeyMaker extends ApiKeyProvider<never> {
  constructor() {
    super({ prefix: 'xan' });
  }

  protected findKey(): null {
    return null;
  }
}

const { key, id, hash } = new ApiKeyMaker().generate();

console.log(`Key for ${name} (shown once, give it to the client):\n  ${key}\n`);
console.log(`Add to SERVICE_ACCOUNT_KEYS (";"-separated):\n  ${id}:${hash}:${name}`);
