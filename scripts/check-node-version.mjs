#!/usr/bin/env node
// Fails when the running Node.js major differs from the one in .nvmrc.
import { readFileSync } from 'node:fs';

const required = readFileSync(new URL('../.nvmrc', import.meta.url), 'utf8')
  .trim()
  .replace(/^v/, '');
const current = process.version.replace(/^v/, '');

// .nvmrc may hold a major ("26") or a full version ("26.13.1"): compare as far as it goes.
const matches = current === required || current.startsWith(`${required}.`);

if (!matches) {
  console.error(`Node.js ${current} is running, but .nvmrc requires ${required}.`);
  console.error(`Run: nvm install ${required} && nvm use ${required}`);
  process.exit(1);
}

console.log(`Node.js ${current} matches .nvmrc (${required}).`);
