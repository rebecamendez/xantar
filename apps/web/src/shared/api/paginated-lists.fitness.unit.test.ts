import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

// A paginated list needs the infinite hook, and Orval only generates it for the operations named in its config.

const ROOT = join(import.meta.dirname, '../../../..');

/** The operations of the API that take a `cursor`, read from the OpenAPI document. */
function paginatedOperations(): string[] {
  const document = readFileSync(join(ROOT, 'api/openapi.yaml'), 'utf8');
  return document
    .split(/^ {6}operationId: /m)
    .slice(1)
    .filter((operation) => /^ {10}name: cursor$/m.test(operation))
    .map((operation) => operation.split('\n')[0] ?? '');
}

describe('Every paginated list of the API', () => {
  describe('given the operations that take a cursor', () => {
    describe('when the Orval config is read', () => {
      const config = readFileSync(join(ROOT, 'web/orval.config.ts'), 'utf8');
      const operations = paginatedOperations();

      it('should find some, or the walk is broken', () => {
        expect(operations.length).toBeGreaterThan(0);
      });

      it.each(operations)('should ask for the infinite hook of %s', (operation) => {
        expect(config).toMatch(new RegExp(`${operation}:\\s*\\{[^}]*useInfinite: true`));
      });
    });
  });
});
