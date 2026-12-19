#!/usr/bin/env node
// Fails when a commit message credits a co-author through a GitHub noreply email: GitHub turns it into the account that owns it,
// so an invented "AI <ai@users.noreply.github.com>" shows a stranger as a contributor. Bots (`[bot]`) and other emails are fine.
//   node scripts/check-coauthors.mjs --message <file>   one commit message, for the commit-msg hook
//   node scripts/check-coauthors.mjs --range <a>..<b>   every commit of a range, for CI
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const TRAILER = /^co-authored-by:.*<[^>]*@users\.noreply\.github\.com>\s*$/gim;

const [mode, value] = process.argv.slice(2);
if (!['--message', '--range'].includes(mode ?? '') || !value) {
  console.error('Usage: check-coauthors.mjs --message <file> | --range <a>..<b>');
  process.exit(2);
}

const messages =
  mode === '--message'
    ? [{ id: 'this commit', text: readFileSync(value, 'utf8') }]
    : execFileSync('git', ['log', '--format=%h%x1f%B%x1e', value], { encoding: 'utf8' })
        .split('\x1e')
        .map((entry) => entry.trim())
        .filter(Boolean)
        .map((entry) => {
          const [id = '', text = ''] = entry.split('\x1f');
          return { id, text };
        });

const problems = messages.flatMap(({ id, text }) =>
  (text.match(TRAILER) ?? []).filter((line) => !line.includes('[bot]')).map((line) => `${id}: ${line.trim()}`),
);

if (problems.length > 0) {
  console.error(
    `A co-author with a GitHub noreply email shows up as that account on GitHub. Remove it:\n${problems.map((problem) => `  - ${problem}`).join('\n')}`,
  );
  process.exit(1);
}
console.log(`Co-authors OK: ${messages.length} commit message${messages.length === 1 ? '' : 's'} checked.`);
