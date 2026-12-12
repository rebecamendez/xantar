import { defineNetworkFixture, type NetworkFixture } from '@msw/playwright';
import type { AnyHandler } from 'msw';
import { HttpNetworkFrame } from 'msw/experimental';

import { BOOK_TABLE_PATH } from '../data/routes';
import { expect, test as base } from './pages';

interface Fixtures {
  readonly handlers: AnyHandler[];
  readonly network: NetworkFixture;
  readonly opened: undefined;
}

/** No handler by default: a test says what the API answers, so no answer is ever made up. */
export const test = base.extend<Fixtures>({
  handlers: [[], { option: true }],
  network: [
    async ({ context, handlers, baseURL }, use) => {
      if (!baseURL) throw new Error('The e2e config must set a baseURL.');
      const ownOrigin = new URL(baseURL).origin;
      const leaks: string[] = [];
      const network = defineNetworkFixture({
        context,
        handlers,
        // Only the web's own files, from its server, pass. The API and everything else needs a handler,
        // so no e2e test ever depends on a real service.
        onUnhandledFrame: ({ frame, defaults }) => {
          if (!(frame instanceof HttpNetworkFrame)) return;
          const { request } = frame.data;
          const url = new URL(request.url);
          if (url.origin === ownOrigin && !url.pathname.startsWith('/api/')) return;
          leaks.push(`${request.method} ${url.href}`);
          defaults.error();
        },
      });
      await network.enable();
      await use(network);
      await network.disable();
      expect(leaks, 'requests that no handler answered').toStrictEqual([]);
    },
    { auto: true },
  ],
  // The page opens already holding a customer's token: the e2e server is started with it.
  opened: [
    async ({ appPage }, use) => {
      await appPage.open(BOOK_TABLE_PATH);
      await use(undefined);
    },
    { auto: true },
  ],
});

export { expect } from './pages';
