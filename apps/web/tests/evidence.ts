import type { PlaywrightTestConfig } from '@playwright/test';

const RECORDING = process.env['EVIDENCE'] === '1';

// The config loads in every worker too: say it once, from the main process.
if (RECORDING && process.env['TEST_WORKER_INDEX'] === undefined) {
  process.stdout.write('🎬 Recording evidence: video, screenshot and trace of every test, not only the failed ones\n');
}

/** `EVIDENCE=1 pnpm test:e2e` keeps all of it for every test, to attach to a ticket. Otherwise only a failure keeps it. */
export const evidence = {
  trace: RECORDING ? 'on' : 'retain-on-failure',
  screenshot: RECORDING ? { mode: 'on', fullPage: true } : 'only-on-failure',
  video: { mode: RECORDING ? 'on' : 'retain-on-failure', size: { width: 1280, height: 720 } },
} satisfies NonNullable<PlaywrightTestConfig['use']>;
