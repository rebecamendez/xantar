// @ts-check
import eslint from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import prettier from 'eslint-config-prettier';
import simpleImportSort from 'eslint-plugin-simple-import-sort';
import globals from 'globals';
import tseslint from 'typescript-eslint';

// repo-code.readonly-over-getters: a getter or setter that only mirrors `this.props.<field>`.
const GETTER_OVER_PROPS =
  "MethodDefinition[kind='get'] ReturnStatement > MemberExpression.argument[object.type='MemberExpression'][object.object.type='ThisExpression']";
const SETTER_OVER_PROPS =
  "MethodDefinition[kind='set'] AssignmentExpression > MemberExpression.left[object.type='MemberExpression'][object.object.type='ThisExpression']";

const JSX_TEXT = 'JSXText[value=/\\S/]';
const JSX_STRING_CHILD = 'JSXExpressionContainer > Literal[value=/\\S/]';
const IMPORT_META_ENV = "MemberExpression[object.type='MetaProperty'][property.name='env']";
const RAW_CONTROL = 'JSXOpeningElement[name.name=/^(button|input|select|textarea)$/]';
const JSX_RAW_HTML = 'JSXAttribute[name.name="dangerouslySetInnerHTML"]';
const JSX_TEXT_ATTRIBUTE = 'JSXAttribute[name.name=/^(placeholder|title|alt|aria-label)$/] > Literal';

export default defineConfig(
  globalIgnores(['**/dist/**', '**/coverage/**', '**/generated/**']),

  eslint.configs.recommended,
  tseslint.configs.strictTypeChecked,
  tseslint.configs.stylisticTypeChecked,

  {
    languageOptions: {
      globals: globals.node,
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    plugins: { 'simple-import-sort': simpleImportSort },
    rules: {
      'simple-import-sort/imports': 'error',
      'simple-import-sort/exports': 'error',
    },
  },

  // Rules that need TypeScript syntax: a JavaScript file could never satisfy them.
  {
    files: ['**/*.ts', '**/*.tsx'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: GETTER_OVER_PROPS,
          message: 'Use a `public readonly` field instead of a getter over a props object.',
        },
        { selector: SETTER_OVER_PROPS, message: 'Change state through a method that checks the rules, not a setter.' },
        { selector: IMPORT_META_ENV, message: 'Read the environment through `env` from shared/config/env.' },
        {
          selector: RAW_CONTROL,
          message: 'Use the component from shared/ui. A control that is missing goes in the design system first.',
        },
        { selector: JSX_RAW_HTML, message: 'Never render text as HTML.' },
        { selector: JSX_TEXT, message: 'Put the text in the locale files and use t().' },
        { selector: JSX_STRING_CHILD, message: 'Put the text in the locale files and use t().' },
        { selector: JSX_TEXT_ATTRIBUTE, message: 'Put the text in the locale files and use t().' },
      ],

      'no-console': 'error',
      'no-restricted-properties': [
        'error',
        { object: 'Temporal', property: 'Now', message: 'Inject Clock instead, so tests can freeze time.' },
        { object: 'Date', property: 'now', message: 'Inject Clock instead, so tests can freeze time.' },
      ],

      '@typescript-eslint/consistent-type-assertions': [
        'error',
        { assertionStyle: 'as', objectLiteralTypeAssertions: 'never' },
      ],
      'no-duplicate-imports': 'error',
      '@typescript-eslint/consistent-type-imports': ['error', { fixStyle: 'inline-type-imports' }],
      '@typescript-eslint/explicit-function-return-type': ['error', { allowExpressions: true }],
      '@typescript-eslint/explicit-member-accessibility': [
        'error',
        { accessibility: 'explicit', overrides: { constructors: 'no-public' } },
      ],
      '@typescript-eslint/prefer-readonly': 'error',
      '@typescript-eslint/switch-exhaustiveness-check': 'error',

      // Nest idioms: modules are empty decorated classes, and DTOs and option types are classes used as shapes.
      '@typescript-eslint/no-extraneous-class': ['error', { allowWithDecorator: true }],
      '@typescript-eslint/no-unsafe-class-instance-assignment': 'off',
    },
  },

  // Production code narrows with checks, never with `as`. Tests and scripts may read framework internals.
  {
    files: ['**/src/**/*.ts'],
    ignores: ['**/*.test.ts'],
    rules: { '@typescript-eslint/no-unsafe-type-assertion': 'error' },
  },

  // repo-api-logging.typed-logger: Pino is imported only by the typed logger, so swapping it touches one folder.
  {
    files: ['**/src/**/*.ts'],
    ignores: ['**/src/shared/infrastructure/logging/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['pino', 'pino/*', 'pino-*', 'nestjs-pino'],
              message: 'Log through TypedLogger (src/shared/infrastructure/logging), never Pino directly.',
            },
          ],
        },
      ],
    },
  },

  // CLI scripts talk to the terminal.
  { files: ['**/scripts/**'], rules: { 'no-console': 'off' } },

  // The one place that reads the real time.
  { files: ['**/system-clock.ts'], rules: { 'no-restricted-properties': 'off' } },

  { files: ['**/*.mjs', '**/*.js', '**/*.cjs'], extends: [tseslint.configs.disableTypeChecked] },

  prettier,
);
