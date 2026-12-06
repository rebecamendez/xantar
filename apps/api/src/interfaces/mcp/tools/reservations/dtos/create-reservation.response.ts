import * as z from 'zod';

import {
  type CreateReservationResult,
  RESERVATION_STATUSES,
} from '../../../../../modules/reservations/application/create-reservation/create-reservation.command.js';
import { toLocal } from '../../../../../shared/domain/local-date-time.js';

export const createReservationResponse = z.strictObject({
  id: z.uuid(),
  tableCode: z.string(),
  status: z.enum(RESERVATION_STATUSES),
  date: z.string().describe("Local date, in the restaurant's time zone."),
  time: z.string().describe("Local time, in the restaurant's time zone."),
  timeZone: z.string().describe("The restaurant's IANA time zone."),
  startsAt: z.string().describe('UTC, RFC 3339.'),
  endsAt: z.string().describe('UTC, RFC 3339.'),
});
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
