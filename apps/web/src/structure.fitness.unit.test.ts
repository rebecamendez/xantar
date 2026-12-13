import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

// Fitness functions: they walk the source tree, so a new page, feature or component is checked without editing this file.

const SRC = import.meta.dirname;

function folders(path: string): string[] {
  return readdirSync(join(SRC, path), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);
}

/** An empty walk would make every check pass without checking anything. */
function nonEmpty<T>(items: readonly T[], what: string): readonly T[] {
  if (items.length === 0) throw new Error(`No ${what} found: the walk is broken`);
  return items;
}

describe('Every page', () => {
  describe('given the folders of pages/', () => {
    describe('when they are read', () => {
      it.each(nonEmpty(folders('pages'), 'pages'))('should have %s-page.tsx exporting Component', (name) => {
        const file = join(SRC, 'pages', name, `${name}-page.tsx`);

        expect(existsSync(file)).toBe(true);
        expect(readFileSync(file, 'utf8')).toMatch(/export function Component\(/);
      });
    });
  });
});

describe('Every feature', () => {
  describe('given the folders of features/', () => {
    describe('when they are read', () => {
      it.each(nonEmpty(folders('features'), 'features'))('should hold only api, model and ui in %s', (name) => {
        const allowed = new Set(['api', 'model', 'ui']);

        expect(folders(join('features', name)).filter((folder) => !allowed.has(folder))).toStrictEqual([]);
      });
    });
  });
});

describe('Every shared component', () => {
  const kinds = ['atoms', 'molecules'].filter((kind) => existsSync(join(SRC, 'shared/ui', kind)));
  const components = kinds.flatMap((kind) =>
    readdirSync(join(SRC, 'shared/ui', kind))
      .filter((file) => file.endsWith('.tsx') && !file.endsWith('.stories.tsx'))
      .map((file) => join('shared/ui', kind, file.replace('.tsx', ''))),
  );

  describe('given the components of atoms/ and molecules/', () => {
    describe('when they are read', () => {
      it.each(nonEmpty(components, 'components'))('should have a story next to %s', (component) => {
        expect(existsSync(join(SRC, `${component}.stories.tsx`))).toBe(true);
      });
    });
  });
});

describe('The mock service worker of Storybook', () => {
  describe('given the script in .storybook/public and the installed msw', () => {
    describe('when their versions are compared', () => {
      it('should be the same, or the stories mock with a stale script', () => {
        const script = readFileSync(join(SRC, '../.storybook/public/mockServiceWorker.js'), 'utf8');
        const { version } = JSON.parse(readFileSync(join(SRC, '../node_modules/msw/package.json'), 'utf8')) as {
          version: string;
        };

        expect(script).toContain(`const PACKAGE_VERSION = '${version}'`);
      });
    });
  });
});
