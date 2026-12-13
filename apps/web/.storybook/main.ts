import type { StorybookConfig } from '@storybook/react-vite';
import remarkGfm from 'remark-gfm';

const config: StorybookConfig = {
  framework: '@storybook/react-vite',
  staticDirs: ['./public'],
  stories: ['../src/**/*.mdx', '../src/**/*.stories.tsx'],
  addons: [
    // MDX does not read Markdown tables unless GFM is on.
    {
      name: '@storybook/addon-docs',
      options: { mdxPluginOptions: { mdxCompileOptions: { remarkPlugins: [remarkGfm] } } },
    },
    '@storybook/addon-a11y',
    '@storybook/addon-vitest',
  ],
  storySorts: [
    {
      order: [
        'Design System',
        ['Welcome', 'Colors', 'Typography', 'Shape'],
        'Components',
        ['Actions', 'Forms', '*'],
        '*',
      ],
    },
  ],
};

export default config;
