import * as z from 'zod';

import {
  type MarkNoShowResult,
  RESERVATION_STATUSES,
} from '#modules/reservations/application/mark-no-show/mark-no-show.command.js';

export const markNoShowResponse = z.strictObject({
  id: z.uuid(),
  status: z.enum(RESERVATION_STATUSES),
});
export type MarkNoShowResponse = z.infer<typeof markNoShowResponse>;

export function toResponse(result: MarkNoShowResult): MarkNoShowResponse {
  return { id: result.reservationId, status: result.status };
}
