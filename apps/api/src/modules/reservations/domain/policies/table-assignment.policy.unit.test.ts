import { describe, expect, it } from 'vitest';

import { exampleTable } from '#test/fixtures/casa-xantar.js';

import { NoTableAvailableError, PartyTooLargeError } from '../reservation.errors.js';
import { PartySize } from '../value-objects/party-size.js';
import { chooseTable } from './table-assignment.policy.js';

const tables = [exampleTable('T5'), exampleTable('T3'), exampleTable('T1'), exampleTable('P1'), exampleTable('B1')];
const noneBusy = new Set<string>();

describe('chooseTable', () => {
  describe('given free tables of several sizes', () => {
    describe('when a party of 3 asks for a table', () => {
      it('should pick the smallest table that fits', () => {
        expect(chooseTable({ tables, partySize: PartySize.of(3), busyTableIds: noneBusy }).code).toBe('T3');
      });
    });

    describe('when a party asks for a zone', () => {
      it('should only look in that zone', () => {
        expect(chooseTable({ tables, partySize: PartySize.of(2), zone: 'terrace', busyTableIds: noneBusy }).code).toBe(
          'P1',
        );
      });
    });
  });

  describe('given two tables of the same size', () => {
    describe('when a party asks for a table', () => {
      it('should break the tie by table code, numerically (T2 before T10)', () => {
        const twins = [exampleTable('T10'), exampleTable('T2')];

        expect(chooseTable({ tables: twins, partySize: PartySize.of(2), busyTableIds: noneBusy }).code).toBe('T2');
      });
    });
  });

  describe('given the smallest tables are held by overlapping reservations', () => {
    describe('when a party of 2 asks for a table', () => {
      it('should skip the busy ones', () => {
        const busy = new Set([exampleTable('T1').id, exampleTable('P1').id]);

        expect(chooseTable({ tables, partySize: PartySize.of(2), busyTableIds: busy }).code).toBe('T3');
      });
    });
  });

  describe('given a party bigger than every table', () => {
    describe('when it asks for a table', () => {
      it('should reject it, because tables are never combined', () => {
        expect(() => chooseTable({ tables, partySize: PartySize.of(7), busyTableIds: noneBusy })).toThrow(
          PartyTooLargeError,
        );
      });

      it('should tell the biggest table it could have used, in its zone when it asks for one', () => {
        const refuse = (zone?: 'terrace'): unknown =>
          catchError(() => chooseTable({ tables, partySize: PartySize.of(7), zone, busyTableIds: noneBusy }));

        expect(refuse()).toMatchObject({ logFields: { maxCapacity: 6 } });
        expect(refuse('terrace')).toMatchObject({ logFields: { maxCapacity: 2 } });
      });
    });
  });

  describe('given every fitting table is busy', () => {
    describe('when a party of 5 asks for a table', () => {
      it('should report no availability', () => {
        const busy = new Set([exampleTable('T5').id]);

        expect(() => chooseTable({ tables, partySize: PartySize.of(5), busyTableIds: busy })).toThrow(
          NoTableAvailableError,
        );
      });
    });
  });
});

function catchError(run: () => unknown): unknown {
  try {
    run();
  } catch (error) {
    return error;
  }
  return undefined;
}
