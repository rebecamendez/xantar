import * as z from 'zod';

import {
  type MarkNoShowResult,
  RESERVATION_STATUSES,
} from '#modules/reservations/application/mark-no-show/mark-no-show.command.js';

export const markNoShowResponse = z
  .object({
    id: z.string().meta({ format: 'uuid' }),
    status: z.enum(RESERVATION_STATUSES),
  })
  .meta({ id: 'MarkNoShowResponse' });
export type MarkNoShowResponse = z.infer<typeof markNoShowResponse>;

export function toResponse(result: MarkNoShowResult): MarkNoShowResponse {
  return { id: result.reservationId, status: result.status };
}
