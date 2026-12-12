import { describe, expect, it } from 'vitest';

import type { {{Pascal}}Command } from './{{kebab}}.command.js';
import { {{Pascal}}UseCase } from './{{kebab}}.use-case.js';

const RESTAURANT_ID = '01900000-0000-7000-8000-000000000001';

describe('{{kebab}}', { tags: ['acceptance'] }, () => {
  const useCase = new {{Pascal}}UseCase();
  const command: {{Pascal}}Command = { actor: { kind: 'staff' }, restaurantId: RESTAURANT_ID };

  describe('given a restaurant', () => {
    describe('when staff run it', () => {
      it('should answer with the restaurant', async () => {
        const result = await useCase.execute(command);

        expect(result).toStrictEqual({ id: RESTAURANT_ID });
      });
    });
  });
});
