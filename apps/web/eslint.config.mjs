// @ts-check
import { defineConfig } from 'eslint/config';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import playwright from 'eslint-plugin-playwright';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';

import root from '../../eslint.config.mjs';

export default defineConfig(
  ...root,
  reactHooks.configs.flat.recommended,
  jsxA11y.flatConfigs.recommended,
  {
    languageOptions: { globals: globals.browser, parserOptions: { tsconfigRootDir: import.meta.dirname } },
  },
  {
    files: ['**/*.stories.tsx', 'src/shared/ui/docs/**', 'src/shared/ui/atoms/**'],
    rules: { 'no-restricted-syntax': 'off' },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-globals': ['error', { name: 'fetch', message: 'Call the API through the generated hooks.' }],
      'no-restricted-imports': [
        'error',
        { patterns: [{ group: ['../../*'], message: 'Use `@/` to reach another layer.' }] },
      ],
    },
  },
  {
    // A story reuses the API's answers of the e2e tests, so both levels promise the same contract.
    files: ['src/**/*.stories.tsx'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [{ regex: '^(\\.\\./){2,}(?!(\\.\\./)*tests/data/)', message: 'Use `@/` to reach another layer.' }],
        },
      ],
    },
  },
  { files: ['src/shared/config/env.ts'], rules: { 'no-restricted-syntax': 'off' } },
  {
    files: ['src/shared/api/http-client.ts'],
    rules: { 'no-restricted-globals': 'off', '@typescript-eslint/no-unsafe-type-assertion': 'off' },
  },

  // Tests and config files
  {
    ...playwright.configs['flat/recommended'],
    files: ['tests/**'],
    rules: {
      ...playwright.configs['flat/recommended'].rules,
      'playwright/no-wait-for-timeout': 'error',
      'playwright/no-skipped-test': 'error',
      'playwright/no-focused-test': 'error',
      'playwright/expect-expect': 'error',
    },
  },
  { files: ['*.config.ts', 'tests/**', 'scripts/**'], languageOptions: { globals: globals.node } },
  // Playwright fixtures call a function named `use`, which is not a React hook.
  { files: ['tests/**'], rules: { 'react-hooks/rules-of-hooks': 'off' } },
);
