import * as z from 'zod';

import { LOCAL_TIME_PATTERN } from '#shared/domain/local-date-time.js';

export const modifyReservationRequest = z
  .strictObject({
    partySize: z.int().min(1).meta({ example: 4 }),
    time: z
      .string()
      .regex(LOCAL_TIME_PATTERN, 'must be HH:mm')
      .meta({ description: "Local time, in the restaurant's time zone. The date stays.", example: '21:30' }),
  })
  .meta({ id: 'ModifyReservationRequest' });
export type ModifyReservationRequest = z.infer<typeof modifyReservationRequest>;
