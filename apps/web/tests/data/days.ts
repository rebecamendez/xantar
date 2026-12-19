import { randomInt } from 'node:crypto';

// Mondays have no shift in the seeded restaurant. 2031-01-06 is a Monday.
export const CLOSED_DAY = '2031-01-06';

// The real database keeps the reservations between runs, so each run asks for another day. The seed is in the report.
export const SEED = Number(process.env['E2E_SEED'] ?? randomInt(1000));

function openDay(daysFrom2032: number): string {
  const day = new Date(Date.UTC(2032, 0, 1 + daysFrom2032));
  if (day.getUTCDay() === 1) day.setUTCDate(day.getUTCDate() + 1);
  return day.toISOString().slice(0, 10);
}

export const RUN_DAY = openDay(SEED);

/** Another day for the test that cancels, so it never shares a card with the one that books. */
export const CANCEL_DAY = openDay(SEED + 1000);

/** The day as the pages write it in English, such as "January 2, 2032". */
export const CANCEL_DAY_LABEL = new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'UTC' }).format(
  new Date(`${CANCEL_DAY}T00:00:00Z`),
);
