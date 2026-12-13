import '../src/index.css';
import './docs.css';

import type { Preview } from '@storybook/react-vite';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { setupWorker } from 'msw/browser';
import { mswLoader } from 'msw-storybook-addon/csf3';
import { useState } from 'react';

import { i18next } from '../src/shared/i18n/i18n';
import { ComponentDocsPage } from './component-docs-page';

// A story that calls the API says what it answers, in its `beforeEach`. As in the e2e tests, only the web's own files pass:
// the API and anything else with no handler is an error, so no story depends on a real service.
const leaks: string[] = [];

const startWorker = async (): Promise<ReturnType<typeof setupWorker>> => {
  const worker = setupWorker();
  await worker.start({
    quiet: true,
    onUnhandledFrame: ({ frame, defaults }) => {
      const { data } = frame;
      if (typeof data !== 'object' || data === null || !('request' in data) || !(data.request instanceof Request))
        return;
      const url = new URL(data.request.url);
      if (url.origin === location.origin && !url.pathname.startsWith('/api/')) return;
      leaks.push(`${data.request.method} ${url.href}`);
      defaults.error();
    },
  });
  return worker;
};

const preview: Preview = {
  parameters: {
    a11y: { test: 'error' },
    docs: { page: ComponentDocsPage },
  },
  globalTypes: {
    theme: { description: 'Theme', toolbar: { icon: 'paintbrush', items: ['light', 'dark'], dynamicTitle: true } },
  },
  initialGlobals: { theme: 'light' },
  loaders: [mswLoader(startWorker)],
  // Stories and their `play` functions are written in English, whatever language the browser is in.
  beforeEach: async () => {
    await i18next.changeLanguage('en');
  },
  afterEach: () => {
    const found = leaks.splice(0);
    if (found.length > 0) throw new Error(`Requests that no handler answered:\n${found.join('\n')}`);
  },
  decorators: [
    (Story, { globals }) => {
      document.documentElement.dataset['theme'] = String(globals['theme']);
      // The story sits on the theme's own background, so a docs page (white, Storybook's) never shows dark tokens on it.
      return (
        <div className="bg-background p-4 text-foreground">
          <Story />
        </div>
      );
    },
    // A client of its own per story, so what one story fetched never reaches the next.
    (Story) => {
      const [client] = useState(
        () => new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } }),
      );
      return (
        <QueryClientProvider client={client}>
          <Story />
        </QueryClientProvider>
      );
    },
  ],
};

export default preview;
