import * as z from 'zod';

import { LOCAL_TIME_PATTERN } from '#shared/domain/local-date-time.js';

export const modifyReservationRequest = z.object({
  restaurantId: z.uuid().describe('The restaurant it is for.'),
  reservationId: z.uuid().describe('The reservation to change.'),
  partySize: z.int().min(1).describe('The new number of people.'),
  time: z
    .string()
    .regex(LOCAL_TIME_PATTERN, 'must be HH:mm')
    .describe("The new local time, in the restaurant's time zone. The date stays."),
});
export type ModifyReservationRequest = z.infer<typeof modifyReservationRequest>;
