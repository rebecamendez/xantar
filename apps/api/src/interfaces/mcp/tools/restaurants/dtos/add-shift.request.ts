import * as z from 'zod';

/** Stricter than `LOCAL_TIME_PATTERN`: the database refuses an hour like 25:99. */
const SHIFT_TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

export const addShiftRequest = z.object({
  restaurantId: z.uuid().describe('The restaurant it is for.'),
  weekday: z.int().min(1).max(7).describe('ISO 8601 weekday: 1 is Monday, 7 is Sunday.'),
  opensAt: z.string().regex(SHIFT_TIME_PATTERN).describe("Local time, HH:mm, in the restaurant's time zone."),
  closesAt: z.string().regex(SHIFT_TIME_PATTERN).describe('Local time, HH:mm, after it opens, the same day.'),
});
export type AddShiftRequest = z.infer<typeof addShiftRequest>;
