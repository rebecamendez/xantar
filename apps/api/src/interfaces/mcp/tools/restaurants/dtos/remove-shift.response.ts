import * as z from 'zod';

import type { RemoveShiftResult } from '#modules/restaurants/application/remove-shift/remove-shift.command.js';

export const removeShiftResponse = z.strictObject({ id: z.uuid() });
export type RemoveShiftResponse = z.infer<typeof removeShiftResponse>;

export function toResponse(result: RemoveShiftResult): RemoveShiftResponse {
  return { id: result.id };
}
