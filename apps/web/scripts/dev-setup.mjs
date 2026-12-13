/**
 * Puts a dev token, minted by the API, in .env.local, so the web can call the API as the seed's customer.
 *
 *   pnpm dev:setup
 *
 * Needs the API set up first (`pnpm dev:setup` in apps/api). Run it again when the token expires, after 7 days.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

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

/** The first time, .env.local is a copy of .env.example; after that, only the token line changes. */
function readBase() {
  // Read and handle "not there", rather than check first: the file could change between the check and the read.
  try {
    return readFileSync(ENV_FILE, 'utf8');
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return readFileSync(EXAMPLE_FILE, 'utf8');
  }
}

const base = readBase();
const line = `VITE_DEV_TOKEN=${token}`;
const next = TOKEN_LINE.test(base) ? base.replace(TOKEN_LINE, () => line) : `${base.trimEnd()}\n${line}\n`;

// Only its owner can read it when it is created: it holds a token.
writeFileSync(ENV_FILE, next, { mode: 0o600 });
console.log('Wrote apps/web/.env.local with a dev token (valid for 7 days, only `pnpm dev` reads it).');
