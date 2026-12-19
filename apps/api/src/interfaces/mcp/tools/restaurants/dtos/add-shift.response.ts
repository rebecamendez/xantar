import * as z from 'zod';

import type { AddShiftResult } from '#modules/restaurants/application/add-shift/add-shift.command.js';

export const addShiftResponse = z.strictObject({
  id: z.uuid(),
  weekday: z.int().min(1).max(7),
  opensAt: z.string(),
  closesAt: z.string(),
});
export type AddShiftResponse = z.infer<typeof addShiftResponse>;

export function toResponse(result: AddShiftResult): AddShiftResponse {
  return { id: result.id, weekday: result.weekday, opensAt: result.opensAt, closesAt: result.closesAt };
}
