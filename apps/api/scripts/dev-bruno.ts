/**
 * Copies the Bruno collection to .tmp/bruno, which git ignores, with a fresh token.
 *
 *   pnpm dev:bruno --sub user-ana --customer <customerId> --restaurant <restaurantId> --role customer
 *
 * Signs as dev:token does, Ana by default.
 * Keeps the requests and the sync state already there. The API refuses tokens older than 8 hours: run it again then.
 */
import { cpSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { basename } from 'node:path';

import { claimsFromArgs, signDevToken } from './sign-token.js';

const TARGET = '.tmp/bruno';
const COLLECTION = `${TARGET}/opencollection.yml`;
const ENVIRONMENT = `${TARGET}/environments/local.yml`;

// Bruno keeps its last sync in the collection file: do not lose it.
cpSync('bruno', TARGET, {
  recursive: true,
  filter: (source) => !(basename(source) === 'opencollection.yml' && existsSync(COLLECTION)),
});

const claims = claimsFromArgs();
const token = signDevToken(claims, '8h');
writeFileSync(ENVIRONMENT, readFileSync(ENVIRONMENT, 'utf8').replace('value: <run pnpm dev:bruno>', `value: ${token}`));

console.log(`Bruno collection ready in apps/api/${TARGET}, signed in as ${claims.sub} (${claims.role}) for 8 hours.`);
