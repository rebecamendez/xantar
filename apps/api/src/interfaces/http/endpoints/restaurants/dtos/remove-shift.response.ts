import * as z from 'zod';

import type { RemoveShiftResult } from '#modules/restaurants/application/remove-shift/remove-shift.command.js';

export const removeShiftResponse = z
  .object({ id: z.string().meta({ format: 'uuid' }) })
  .meta({ id: 'RemoveShiftResponse' });
export type RemoveShiftResponse = z.infer<typeof removeShiftResponse>;

export function toResponse(result: RemoveShiftResult): RemoveShiftResponse {
  return { id: result.id };
}
