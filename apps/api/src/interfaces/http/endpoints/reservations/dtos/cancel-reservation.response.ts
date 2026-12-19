import * as z from 'zod';

import {
  type CancelReservationResult,
  RESERVATION_STATUSES,
} from '#modules/reservations/application/cancel-reservation/cancel-reservation.command.js';

export const cancelReservationResponse = z
  .object({
    id: z.string().meta({ format: 'uuid' }),
    status: z.enum(RESERVATION_STATUSES),
  })
  .meta({ id: 'CancelReservationResponse' });
export type CancelReservationResponse = z.infer<typeof cancelReservationResponse>;

export function toResponse(result: CancelReservationResult): CancelReservationResponse {
  return { id: result.reservationId, status: result.status };
}
