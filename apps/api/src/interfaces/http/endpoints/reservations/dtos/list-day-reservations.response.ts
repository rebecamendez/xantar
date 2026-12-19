import * as z from 'zod';

import {
  type ListDayReservationsResult,
  RESERVATION_STATUSES,
  TABLE_ZONES,
} from '#modules/reservations/application/list-day-reservations/list-day-reservations.query.js';

const dayReservation = z
  .object({
    id: z.string().meta({ format: 'uuid' }),
    time: z.string().meta({ example: '21:00', description: 'In the restaurant time zone.' }),
    partySize: z.int().min(1).meta({ example: 2 }),
    status: z.enum(RESERVATION_STATUSES),
    tableCode: z.string().meta({ example: 'T1' }),
    zone: z.enum(TABLE_ZONES),
    customerName: z.string().meta({ example: 'Ana García' }),
    customerPhone: z.string().meta({ example: '+34600000101' }),
    customerNoShowCount: z.int().min(0).meta({
      example: 1,
      description: 'Counting every no-show, this reservation included.',
    }),
  })
  .meta({ id: 'DayReservation' });

export const listDayReservationsResponse = z
  .object({
    date: z.string().meta({ format: 'date' }),
    noShowThreshold: z.int().min(1).meta({ example: 3, description: 'No-shows after which a customer cannot book.' }),
    reservations: z.array(dayReservation).meta({ description: 'The earliest first.' }),
  })
  .meta({ id: 'ListDayReservationsResponse' });
export type ListDayReservationsResponse = z.infer<typeof listDayReservationsResponse>;

export function toResponse(result: ListDayReservationsResult): ListDayReservationsResponse {
  return {
    ...result,
    reservations: result.reservations.map(({ reservationId, ...reservation }) => ({
      id: reservationId,
      ...reservation,
    })),
  };
}
