import * as z from 'zod';

import {
  type CreateReservationResult,
  RESERVATION_STATUSES,
} from '../../../../../modules/reservations/application/create-reservation/create-reservation.command.js';
import { toLocal } from '../../../../../shared/domain/local-date-time.js';

export const createReservationResponse = z
  .object({
    id: z.string().meta({ format: 'uuid' }),
    tableCode: z.string().meta({ example: 'T3' }),
    status: z.enum(RESERVATION_STATUSES),
    date: z
      .string()
      .meta({ format: 'date', description: "Local date, in the restaurant's time zone.", example: '2030-06-15' }),
    time: z.string().meta({ description: "Local time, in the restaurant's time zone.", example: '21:00' }),
    timeZone: z.string().meta({ description: "The restaurant's IANA time zone.", example: 'Europe/Madrid' }),
    startsAt: z.string().meta({ format: 'date-time', description: 'UTC.', example: '2030-06-15T19:00:00Z' }),
    endsAt: z.string().meta({ format: 'date-time', description: 'UTC.', example: '2030-06-15T20:30:00Z' }),
  })
  .meta({ id: 'CreateReservationResponse' });
export type CreateReservationResponse = z.infer<typeof createReservationResponse>;

export function toResponse(result: CreateReservationResult): CreateReservationResponse {
  return {
    id: result.reservationId,
    tableCode: result.tableCode,
    status: result.status,
    ...toLocal(result.startsAt, result.timeZone),
    timeZone: result.timeZone,
    startsAt: result.startsAt.toString(),
    endsAt: result.endsAt.toString(),
  };
}
