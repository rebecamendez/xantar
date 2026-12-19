import * as z from 'zod';

import type { AddShiftResult } from '#modules/restaurants/application/add-shift/add-shift.command.js';

export const addShiftResponse = z
  .object({
    id: z.string().meta({ format: 'uuid' }),
    weekday: z.int().min(1).max(7),
    opensAt: z.string(),
    closesAt: z.string(),
  })
  .meta({ id: 'AddShiftResponse' });
export type AddShiftResponse = z.infer<typeof addShiftResponse>;

export function toResponse(result: AddShiftResult): AddShiftResponse {
  return { id: result.id, weekday: result.weekday, opensAt: result.opensAt, closesAt: result.closesAt };
}
