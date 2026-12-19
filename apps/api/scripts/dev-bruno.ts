/**
 * Copies the Bruno collection to .tmp/bruno, which git ignores, with a fresh token for Ana.
 *
 *   pnpm dev:bruno
 *
 * Keeps the requests already there. The API refuses tokens older than 8 hours: run it again then.
 */
import { cpSync, readFileSync, writeFileSync } from 'node:fs';

import { ANA, signDevToken } from './sign-token.js';

const TARGET = '.tmp/bruno';
const ENVIRONMENT = `${TARGET}/environments/local.yml`;

cpSync('bruno', TARGET, { recursive: true });

const token = signDevToken(ANA, '8h');
writeFileSync(ENVIRONMENT, readFileSync(ENVIRONMENT, 'utf8').replace('value: <run pnpm dev:bruno>', `value: ${token}`));

console.log(`Bruno collection ready in apps/api/${TARGET}, signed in as Ana for 8 hours.`);
