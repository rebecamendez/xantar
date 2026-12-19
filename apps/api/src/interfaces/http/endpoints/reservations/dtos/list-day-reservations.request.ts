import * as z from 'zod';

import { LOCAL_DATE_PATTERN } from '#shared/domain/local-date-time.js';

// No `.meta({ id })`: Swagger only lists an inline schema as query parameters.
export const listDayReservationsRequest = z.strictObject({
  date: z
    .string()
    .regex(LOCAL_DATE_PATTERN, 'must be YYYY-MM-DD')
    .meta({ description: "Local date, in the restaurant's time zone.", example: '2030-06-15' }),
});
export type ListDayReservationsRequest = z.infer<typeof listDayReservationsRequest>;
