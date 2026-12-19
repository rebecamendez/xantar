import * as z from 'zod';

import { TABLE_ZONES } from '#modules/reservations/application/check-availability/check-availability.query.js';
import { LOCAL_DATE_PATTERN, LOCAL_TIME_PATTERN } from '#shared/domain/local-date-time.js';

export const checkAvailabilityRequest = z.object({
  restaurantId: z.uuid().describe('The restaurant to ask.'),
  partySize: z.int().min(1).describe('How many people.'),
  date: z.string().regex(LOCAL_DATE_PATTERN).describe("Local date, YYYY-MM-DD, in the restaurant's time zone."),
  time: z.string().regex(LOCAL_TIME_PATTERN).describe("Local time, HH:mm, in the restaurant's time zone."),
  zone: z.enum(TABLE_ZONES).optional().describe('Only count tables in this zone.'),
  ignoreReservationId: z
    .uuid()
    .optional()
    .describe('A reservation to leave out, so one being changed does not compete with itself.'),
});
export type CheckAvailabilityRequest = z.infer<typeof checkAvailabilityRequest>;
