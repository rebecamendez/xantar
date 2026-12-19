import * as z from 'zod';

import { pageResponseShape } from '#interfaces/http/pagination/page.response.js';
import {
  type ListMyReservationsResult,
  RESERVATION_STATUSES,
  TABLE_ZONES,
} from '#modules/reservations/application/list-my-reservations/list-my-reservations.query.js';

const myReservation = z
  .object({
    id: z.string().meta({ format: 'uuid' }),
    restaurantId: z.string().meta({ format: 'uuid' }),
    restaurantName: z.string().meta({ example: 'Casa Xantar' }),
    date: z.string().meta({ format: 'date', description: 'In the restaurant time zone.' }),
    time: z.string().meta({ example: '21:00', description: 'In the restaurant time zone.' }),
    partySize: z.number().int(),
    status: z.enum(RESERVATION_STATUSES),
    tableCode: z.string().meta({ example: 'T1' }),
    zone: z.enum(TABLE_ZONES),
  })
  .meta({ id: 'MyReservation' });

export const listMyReservationsResponse = z
  .object({
    reservations: z.array(myReservation).meta({ description: 'In the order of the `when` asked.' }),
    ...pageResponseShape,
  })
  .meta({ id: 'ListMyReservationsResponse' });
export type ListMyReservationsResponse = z.infer<typeof listMyReservationsResponse>;

export function toResponse(result: ListMyReservationsResult): ListMyReservationsResponse {
  return {
    reservations: result.reservations.map(({ reservationId, ...reservation }) => ({
      id: reservationId,
      ...reservation,
    })),
    nextCursor: result.nextCursor,
  };
}
