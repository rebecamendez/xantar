import * as z from 'zod';

import { pageRequestShape } from '#interfaces/http/pagination/page.request.js';
import { RESERVATION_TIMINGS } from '#modules/reservations/application/list-my-reservations/list-my-reservations.query.js';

// No `.meta({ id })`: Swagger only lists an inline schema as query parameters.
export const listMyReservationsRequest = z.strictObject({
  when: z
    .enum(RESERVATION_TIMINGS)
    .default('upcoming')
    .meta({ description: 'Upcoming ones, the soonest first, or past ones, the most recent first.' }),
  ...pageRequestShape,
});
export type ListMyReservationsRequest = z.infer<typeof listMyReservationsRequest>;
