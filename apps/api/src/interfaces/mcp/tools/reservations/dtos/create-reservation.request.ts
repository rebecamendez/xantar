import * as z from 'zod';

import { TABLE_ZONES } from '../../../../../modules/reservations/application/create-reservation/create-reservation.command.js';
import { LOCAL_DATE_PATTERN, LOCAL_TIME_PATTERN } from '../../../../../shared/domain/local-date-time.js';

export const createReservationRequest = z.object({
  restaurantId: z.uuid().describe('The restaurant to book at.'),
  customerId: z.uuid().describe('The customer the table is for.'),
  partySize: z.int().min(1).describe('How many people.'),
  date: z.string().regex(LOCAL_DATE_PATTERN).describe("Local date, YYYY-MM-DD, in the restaurant's time zone."),
  time: z.string().regex(LOCAL_TIME_PATTERN).describe("Local time, HH:mm, in the restaurant's time zone."),
  zone: z.enum(TABLE_ZONES).optional().describe('Only book in this zone.'),
});
export type CreateReservationRequest = z.infer<typeof createReservationRequest>;
