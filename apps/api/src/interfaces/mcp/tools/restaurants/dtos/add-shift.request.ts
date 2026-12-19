import * as z from 'zod';

import { LOCAL_TIME_PATTERN } from '#shared/domain/local-date-time.js';

export const addShiftRequest = z.object({
  restaurantId: z.uuid().describe('The restaurant it is for.'),
  weekday: z.int().min(1).max(7).describe('ISO 8601 weekday: 1 is Monday, 7 is Sunday.'),
  opensAt: z.string().regex(LOCAL_TIME_PATTERN).describe("Local time, HH:mm, in the restaurant's time zone."),
  closesAt: z.string().regex(LOCAL_TIME_PATTERN).describe('Local time, HH:mm, after it opens, the same day.'),
});
export type AddShiftRequest = z.infer<typeof addShiftRequest>;
