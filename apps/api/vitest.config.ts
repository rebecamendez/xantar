import swc from 'unplugin-swc';
import { defineConfig } from 'vitest/config';
import type { Reporter, Vitest } from 'vitest/node';

// SWC replaces esbuild so Nest's decorator metadata is emitted, as tsc does.
// Starting Postgres in Testcontainers can take longer than Vitest's 10 s. The image is pulled once before, by PULL_IMAGES.
const DATABASE_HOOK_TIMEOUT = 120_000;
const PULL_IMAGES = 'test/support/pull-images.global-setup.ts';
const INTERFACES_UNIT = 'src/interfaces/**/*.unit.test.ts';
const APPLICATION_UNIT = 'src/modules/*/application/**/*.unit.test.ts';

// Vitest prints no path for the HTML report, so a terminal can open it with one click.
class CoverageLink implements Reporter {
  private enabled = false;

  public onInit(vitest: Vitest): void {
    this.enabled = vitest.config.coverage.enabled;
  }

  public onTestRunEnd(): void {
    if (this.enabled) process.stdout.write('\nHTML report: coverage/index.html\n');
  }
}

export default defineConfig({
  plugins: [swc.vite()],
  ssr: { resolve: { conditions: ['xantar:source'] } },
  test: {
    // One line per file; --reporter=tree expands every scenario.
    reporters: [['default', { summary: false }], new CoverageLink()],
    coverage: {
      provider: 'v8',
      reporter: ['text-summary', 'html'],
      include: ['src/**/*.ts'],
      exclude: ['src/**/*.test.ts', 'src/main.ts', 'src/openapi.ts', 'src/shared/infrastructure/postgres/generated/**'],
    },
    tags: [{ name: 'acceptance', description: "A use case's acceptance criteria, one scenario each." }],
    projects: [
      {
        extends: true,
        test: { name: { label: 'unit:interfaces', color: 'magenta' }, include: [INTERFACES_UNIT] },
      },
      {
        extends: true,
        test: { name: { label: 'unit:application', color: 'blue' }, include: [APPLICATION_UNIT] },
      },
      {
        extends: true,
        // Everything else, so a unit test outside the other two layers still runs.
        test: {
          name: { label: 'unit:domain', color: 'green' },
          include: ['src/**/*.unit.test.ts'],
          exclude: [INTERFACES_UNIT, APPLICATION_UNIT],
        },
      },
      {
        extends: true,
        test: {
          name: 'integration',
          include: ['src/**/*.integration.test.ts'],
          hookTimeout: DATABASE_HOOK_TIMEOUT,
          globalSetup: [PULL_IMAGES],
        },
      },
      {
        extends: true,
        test: {
          name: 'e2e',
          include: ['src/**/*.e2e.test.ts', 'scripts/**/*.e2e.test.ts'],
          hookTimeout: DATABASE_HOOK_TIMEOUT,
          globalSetup: [PULL_IMAGES],
        },
      },
    ],
  },
});
