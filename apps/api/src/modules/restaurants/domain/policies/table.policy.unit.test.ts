import { describe, expect, it } from 'vitest';

import { exampleTable } from '#test/fixtures/casa-xantar.js';

import { TableCodeTakenError, TableInUseError, TableTooSmallError } from '../restaurant.errors.js';
import { assertTableCodeFree, assertTableHolds, assertTableUnused } from './table.policy.js';

const t1 = exampleTable('T1');
const t2 = exampleTable('T2');

describe('assertTableCodeFree', () => {
  describe('given a restaurant with tables T1 and T2', () => {
    it('should accept a new code', () => {
      expect(() => {
        assertTableCodeFree([t1, t2], 'T9');
      }).not.toThrow();
    });

    it('should refuse a code another table has', () => {
      expect(() => {
        assertTableCodeFree([t1, t2], 'T2', t1.id);
      }).toThrow(TableCodeTakenError);
    });

    it('should let a table keep its own code', () => {
      expect(() => {
        assertTableCodeFree([t1, t2], 'T1', t1.id);
      }).not.toThrow();
    });
  });
});

describe('assertTableUnused', () => {
  it('should accept a table with nothing to come', () => {
    expect(() => {
      assertTableUnused({ reservations: 0, largestPartySize: 0 });
    }).not.toThrow();
  });

  it('should refuse a table with a reservation to come', () => {
    expect(() => {
      assertTableUnused({ reservations: 1, largestPartySize: 2 });
    }).toThrow(TableInUseError);
  });
});

describe('assertTableHolds', () => {
  it.each([
    [4, 4, false],
    [4, 3, true],
    [0, 1, false],
  ])('should check a party of %i against a capacity of %i', (largestPartySize, capacity, refused) => {
    const check = (): void => {
      assertTableHolds({ reservations: 1, largestPartySize }, capacity);
    };

    if (refused) expect(check).toThrow(TableTooSmallError);
    else expect(check).not.toThrow();
  });
});
