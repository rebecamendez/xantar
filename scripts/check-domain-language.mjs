#!/usr/bin/env node
// Fails when a file git would track, even before it is staged, uses a word the glossary says not to: the "Not" column of docs/context/domain.md.
// It checks words, not meaning: "to book" is fine, "a booking" is not. It reads identifiers too, splitting camelCase and kebab-case first.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';

const GLOSSARY = 'docs/context/domain.md';
// Files that must name the banned words: the glossary, the rule, this script, and migrations already applied.
const SKIP = [
  GLOSSARY,
  '.claude/rules/repo-language.md',
  'scripts/check-domain-language.mjs',
  'pnpm-lock.yaml',
  /\/migrations\//,
  /\.(png|jpg|ico|svg|woff2?)$/,
];

const rows = readFileSync(GLOSSARY, 'utf8')
  .split('## Glossary')[1]
  .split(/\n## /)[0]
  .split('\n')
  .filter((line) => line.startsWith('| **'));
const banned = rows.flatMap((row) => {
  const [, term, , not] = row.split('|').map((cell) => cell.trim());
  return [...(not ?? '').matchAll(/`([^`]+)`/g)].map(([, word]) => ({ word, term: term.replaceAll('*', '') }));
});
if (banned.length === 0) throw new Error(`No banned words found in the "Not" column of ${GLOSSARY}.`);

const escape = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const patternFor = (word) => {
  // "opening hours" also bans "opening-hours" and "opening_hours".
  const parts = word
    .split(/[\s_-]+/)
    .filter(Boolean)
    .map(escape);
  return new RegExp(`\\b${parts.join('[\\s_-]+')}\\b`, 'i');
};
const patterns = banned.map(({ word, term }) => ({ term, word, pattern: patternFor(word) }));

// A word glued to the next one in an identifier has no word boundary of its own: BookingInThePastError, bookingSchema.
const splitIdentifiers = (line) =>
  line.replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2').replace(/([a-z0-9])([A-Z])/g, '$1 $2');

// --others brings the files not staged yet: otherwise `pnpm lint` passes before `git add` and fails in CI.
// A deletion not staged yet stays in the index but is gone from disk: skip it instead of failing to read it.
const files = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { encoding: 'utf8' })
  .split('\n')
  .filter(
    (file) =>
      file && existsSync(file) && !SKIP.some((skip) => (typeof skip === 'string' ? file === skip : skip.test(file))),
  );

const offenders = files.flatMap((file) =>
  readFileSync(file, 'utf8')
    .split('\n')
    .flatMap((line, index) => {
      const text = splitIdentifiers(line);
      return patterns
        .filter(({ pattern }) => pattern.test(text))
        .map(
          ({ word, term }) => `${file}:${String(index + 1)}: "${word}" is not a word of the glossary, say "${term}"`,
        );
    }),
);

if (offenders.length > 0) {
  console.error(`The glossary (${GLOSSARY}) says otherwise:\n${offenders.join('\n')}`);
  process.exit(1);
}
console.log(`Every file speaks the glossary (${String(banned.length)} words checked).`);
