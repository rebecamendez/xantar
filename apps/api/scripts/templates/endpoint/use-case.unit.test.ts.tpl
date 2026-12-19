import { describe, expect, it } from 'vitest';

import type { {{Pascal}}{{Kind}} } from './{{kebab}}.{{kind}}.js';
import { {{Pascal}}UseCase } from './{{kebab}}.use-case.js';

const RESTAURANT_ID = '01900000-0000-7000-8000-000000000001';

describe('{{kebab}}', { tags: ['acceptance'] }, () => {
  const useCase = new {{Pascal}}UseCase();
  const {{kind}}: {{Pascal}}{{Kind}} = { actor: { kind: 'staff' }, restaurantId: RESTAURANT_ID{{pageQueryLiteral}} };

  describe('given a restaurant', () => {
    describe('when staff run it', () => {
      it('should answer with the restaurant', async () => {
        const result = await useCase.execute({{kind}});

        expect(result).toStrictEqual({ id: RESTAURANT_ID{{pageResult}} });
      });
    });
  });
});
