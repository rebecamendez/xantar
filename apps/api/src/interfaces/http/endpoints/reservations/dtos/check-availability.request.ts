import * as z from 'zod';

import { TABLE_ZONES } from '#modules/reservations/application/check-availability/check-availability.query.js';
import { LOCAL_DATE_PATTERN, LOCAL_TIME_PATTERN } from '#shared/domain/local-date-time.js';

// No `.meta({ id })`: Swagger only lists an inline schema as query parameters.
export const checkAvailabilityRequest = z.strictObject({
  partySize: z.coerce.number().int().min(1).meta({ example: 2 }),
  date: z
    .string()
    .regex(LOCAL_DATE_PATTERN, 'must be YYYY-MM-DD')
    .meta({ description: "Local date, in the restaurant's time zone.", example: '2030-06-15' }),
  time: z
    .string()
    .regex(LOCAL_TIME_PATTERN, 'must be HH:mm')
    .meta({ description: "Local time, in the restaurant's time zone.", example: '21:00' }),
  zone: z.enum(TABLE_ZONES).optional().meta({ description: 'Only count tables in this zone.' }),
  ignoreReservationId: z.uuid().optional().meta({
    description: 'A reservation to leave out, so one being changed does not compete with itself.',
    example: '01900000-0000-7000-8000-000000000a01',
  }),
});
export type CheckAvailabilityRequest = z.infer<typeof checkAvailabilityRequest>;
