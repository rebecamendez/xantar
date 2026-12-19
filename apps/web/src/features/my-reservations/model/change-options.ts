const STEP_MINUTES = 15;
const STEPS_EACH_SIDE = 3;
const DAY_MINUTES = 24 * 60;

/** The most people the biggest table seats: the party sizes a customer can change to. */
export const PARTY_SIZES: readonly number[] = [1, 2, 3, 4, 5, 6, 7, 8];

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

/** The times around the current one, on the quarter hour and within the same day: the only ones a change can move to. */
export function timesAround(time: string): readonly string[] {
  const [hours = 0, minutes = 0] = time.split(':').map(Number);
  const current = hours * 60 + minutes;
  return Array.from({ length: STEPS_EACH_SIDE * 2 + 1 }, (_, i) => current + (i - STEPS_EACH_SIDE) * STEP_MINUTES)
    .filter((minute) => minute >= 0 && minute < DAY_MINUTES)
    .map((minute) => `${pad(Math.floor(minute / 60))}:${pad(minute % 60)}`);
}
