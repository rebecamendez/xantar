/**
 * Creates a service account API key.
 *
 *   pnpm dev:api-key voice-agent <restaurantId>[,<restaurantId>...]
 *
 * Prints the key (give it to the client, once) and the SERVICE_ACCOUNT_KEYS entry (store only that).
 */
import { ApiKeyProvider } from '@nestjs/authentication';

const [name, restaurants] = process.argv.slice(2);
if (!name || !/^[a-z0-9-]+$/.test(name) || !restaurants)
  throw new Error(
    'Usage: pnpm dev:api-key <name> <restaurantId>[,<restaurantId>...], e.g. pnpm dev:api-key voice-agent <id>',
  );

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
console.log(`Add to SERVICE_ACCOUNT_KEYS (";"-separated):\n  ${id}:${hash}:${name}:${restaurants}`);
