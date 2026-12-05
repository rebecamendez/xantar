#!/usr/bin/env node
// Fails when a package.json declares a floating version range (^, ~, >, <, *, x, latest).
// It reads the declared ranges, not `pnpm ls`, which only reports already-resolved versions.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const FIELDS = ['dependencies', 'devDependencies', 'optionalDependencies'];
const FLOATING = /^(?:[~^<>]|\*$|x$|latest$)/i;

const projects = JSON.parse(execFileSync('pnpm', ['ls', '-r', '--json', '--depth', '-1'], { encoding: 'utf8' }));

const offenders = projects.flatMap(({ path }) => {
  const pkg = JSON.parse(readFileSync(`${path}/package.json`, 'utf8'));
  return FIELDS.flatMap((field) =>
    Object.entries(pkg[field] ?? {})
      .filter(([, range]) => FLOATING.test(range))
      .map(([name, range]) => `${pkg.name} ${field}: ${name}@${range}`),
  );
});

if (offenders.length > 0) {
  console.error('Floating dependency versions found. Pin them to an exact version:\n');
  for (const offender of offenders) console.error(`  - ${offender}`);
  process.exit(1);
}

console.log('All dependency versions are pinned.');
