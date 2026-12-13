/**
 * Draws the README's hearth scene from its story: an animated GIF that loops with no jump, and a still image.
 *
 *   pnpm readme:illustration
 *
 * Needs Storybook running (`pnpm storybook`) and ffmpeg. Writes docs/assets/hearth-scene.gif and .png at the repo root.
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { chromium } from 'playwright';

const STORY = 'http://localhost:6006/iframe.html?id=components-brand-hearthscene--default&viewMode=story';
const ASSETS = fileURLToPath(new URL('../../../docs/assets/', import.meta.url));
const FPS = 15;
const WIDTH = 640;

const repeats = (loop, period) => Math.max(1, Math.round(loop / period));

/** The loop, between 6 and 20 s, where every animation repeats a whole number of times with its pace changed least. */
function bestLoop(periods) {
  let best = { seconds: 0, change: Infinity };
  for (let tenths = 60; tenths <= 200; tenths++) {
    const seconds = tenths / 10;
    const change = Math.max(...periods.map((p) => Math.abs(seconds / repeats(seconds, p) - p) / p));
    if (change < best.change) best = { seconds, change };
  }
  return best;
}

const frames = mkdtempSync(join(tmpdir(), 'hearth-'));
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 640, height: 480 }, deviceScaleFactor: 2 });
  await page.goto(STORY).catch((cause) => {
    throw new Error('Could not open the story: is Storybook running (`pnpm storybook`)?', { cause });
  });
  // The scene is decorative, so it is the first element hidden from screen readers in the story.
  const scene = page.locator('#storybook-root [aria-hidden="true"]').first();
  await scene.waitFor();
  // Square corners: a rounded one would show the page behind it.
  await scene.evaluate((element) => (element.style.borderRadius = '0'));

  const periods = await page.evaluate(() => document.getAnimations().map((a) => a.effect.getTiming().duration / 1000));
  if (periods.length === 0) throw new Error('The scene has no animations to loop.');
  const loop = bestLoop(periods);
  const stretches = periods.map((p) => (p * repeats(loop.seconds, p)) / loop.seconds);
  console.log(
    `A ${String(loop.seconds)} s loop, each animation within ${(loop.change * 100).toFixed(1)}% of its pace.`,
  );

  for (let i = 0; i < Math.round(loop.seconds * FPS); i++) {
    // Every animation paused at the frame's time, stretched to fit the loop, and well past its delay,
    // so the frame after the last one is the first one again.
    await page.evaluate(
      ([ms, stretch]) => {
        document.getAnimations().forEach((a, n) => {
          a.pause();
          a.currentTime = (100_000 + ms) * stretch[n];
        });
      },
      [(i * 1000) / FPS, stretches],
    );
    await scene.screenshot({ path: join(frames, `${String(i).padStart(4, '0')}.png`) });
  }

  const scale = `scale=${String(WIDTH)}:-1:flags=lanczos`;
  const ffmpeg = (...args) => execFileSync('ffmpeg', ['-loglevel', 'error', '-y', ...args], { stdio: 'inherit' });
  // One palette for the whole loop, so the colors do not flicker from frame to frame.
  ffmpeg(
    ...['-framerate', String(FPS), '-i', join(frames, '%04d.png')],
    ...['-vf', `${scale},split[a][b];[a]palettegen=stats_mode=full[p];[b][p]paletteuse=dither=sierra2_4a`],
    ...['-loop', '0', join(ASSETS, 'hearth-scene.gif')],
  );
  ffmpeg('-i', join(frames, '0000.png'), '-vf', scale, join(ASSETS, 'hearth-scene.png'));
} finally {
  await browser.close();
  rmSync(frames, { recursive: true, force: true });
}
console.log(`Written to ${ASSETS}`);
