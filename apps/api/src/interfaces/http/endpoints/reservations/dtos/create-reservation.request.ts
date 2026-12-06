import * as z from 'zod';

import { TABLE_ZONES } from '../../../../../modules/reservations/application/create-reservation/create-reservation.command.js';
import { LOCAL_DATE_PATTERN, LOCAL_TIME_PATTERN } from '../../../../../shared/domain/local-date-time.js';

export const createReservationRequest = z
  .strictObject({
    customerId: z
      .uuid()
      .meta({ description: 'The customer the table is for.', example: '01900000-0000-7000-8000-000000000101' }),
    partySize: z.int().min(1).meta({ example: 2 }),
    date: z
      .string()
      .regex(LOCAL_DATE_PATTERN, 'must be YYYY-MM-DD')
      .meta({ description: "Local date, in the restaurant's time zone.", example: '2030-06-15' }),
    time: z
      .string()
      .regex(LOCAL_TIME_PATTERN, 'must be HH:mm')
      .meta({ description: "Local time, in the restaurant's time zone.", example: '21:00' }),
    zone: z.enum(TABLE_ZONES).optional().meta({ description: 'Only book in this zone.' }),
  })
  .meta({ id: 'CreateReservationRequest' });
export type CreateReservationRequest = z.infer<typeof createReservationRequest>;
