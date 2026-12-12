import { SEED } from '../data/days';
import { BOOK_TABLE_PATH } from '../data/routes';
import { test as base } from './pages';

interface Fixtures {
  readonly opened: undefined;
}

/** The page opens holding the real token the build was made with, and the seed of the run goes in the report so a failure can be repeated. */
export const test = base.extend<Fixtures>({
  opened: [
    async ({ appPage }, use, testInfo) => {
      testInfo.annotations.push({ type: 'seed', description: String(SEED) });
      await appPage.open(BOOK_TABLE_PATH);
      await use(undefined);
    },
    { auto: true },
  ],
});

export { expect } from './pages';
