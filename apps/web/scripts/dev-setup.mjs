import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const ENV_FILE = new URL('../.env.local', import.meta.url);

/** Mints a dev token with the API's own script, so nobody pastes or commits one. It is never printed. */
function mintToken() {
  try {
    const output = execFileSync('pnpm', ['--silent', '--filter', '@xantar/api', 'dev:token', '--ttl', '7d'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    return output.trim().split('\n').at(-1);
  } catch {
    throw new Error('Could not mint a token: run `pnpm dev:setup` in apps/api first, so it has its .env.');
  }
}

const token = mintToken();
if (!token) throw new Error('The API printed no token.');

const EXAMPLE_FILE = new URL('../.env.example', import.meta.url);
const TOKEN_LINE = /^#?\s*VITE_DEV_TOKEN=.*$/m;

// The first time, .env.local is a copy of .env.example; after that, only the token line changes.
const base = readFileSync(existsSync(ENV_FILE) ? ENV_FILE : EXAMPLE_FILE, 'utf8');
const line = `VITE_DEV_TOKEN=${token}`;
const next = TOKEN_LINE.test(base) ? base.replace(TOKEN_LINE, () => line) : `${base.trimEnd()}\n${line}\n`;

writeFileSync(ENV_FILE, next);
console.log('Wrote apps/web/.env.local with a dev token (valid for 7 days, only `pnpm dev` reads it).');
