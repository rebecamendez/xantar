import type { OpenAPIObject } from '@nestjs/swagger';
import { describe, expect, it } from 'vitest';

import { useTestApp } from '#test/support/e2e.js';
import { type Operation, operationsOf, resolveSchema } from '#test/support/openapi.js';

import { createOpenApiDocument } from './openapi.js';

// Fitness function: a new list endpoint fails until someone decides whether it is paginated or bounded.

/** A list the business itself limits: say why. */
const BOUNDED_LISTS: Record<string, string> = {
  listDayReservations: 'one restaurant day: tens of rows',
};

/** A list that must be paginated and is not yet: remove it from here when it is. */
const TO_PAGINATE: Record<string, string> = {
  listMyReservations: 'ticket #76',
};

function isList(document: OpenAPIObject, operation: Operation): boolean {
  if (operation.success?.type === 'array') return true;
  return Object.values(operation.success?.properties ?? {}).some(
    (property) => resolveSchema(document, property)?.type === 'array',
  );
}

describe('Every list endpoint', () => {
  const api = useTestApp();

  function lists(): { operation: Operation; paginated: boolean }[] {
    const document = createOpenApiDocument(api.app);
    const operations = operationsOf(document).filter(
      (operation) => operation.method === 'GET' && isList(document, operation),
    );
    // An empty walk would make every check below pass without checking anything.
    expect(operations.length).toBeGreaterThan(0);
    return operations.map((operation) => {
      const { parameters } = operation;
      return { operation, paginated: parameters.includes('limit') && parameters.includes('cursor') };
    });
  }

  describe('given every GET that answers a list', () => {
    it('should be paginated with limit and cursor, or declared bounded or to paginate', () => {
      const open = lists().filter(
        ({ operation, paginated }) =>
          !paginated && !(operation.operationId in BOUNDED_LISTS) && !(operation.operationId in TO_PAGINATE),
      );

      expect(open.map(({ operation }) => operation.operationId)).toStrictEqual([]);
    });

    it('should name only lists that exist and are not paginated yet', () => {
      const unpaginated = lists()
        .filter(({ paginated }) => !paginated)
        .map(({ operation }) => operation.operationId);

      expect(
        [...Object.keys(BOUNDED_LISTS), ...Object.keys(TO_PAGINATE)].filter((id) => !unpaginated.includes(id)),
      ).toStrictEqual([]);
    });
  });
});
