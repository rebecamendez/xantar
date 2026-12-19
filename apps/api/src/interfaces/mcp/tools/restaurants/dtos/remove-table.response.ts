import * as z from 'zod';

import type { RemoveTableResult } from '#modules/restaurants/application/remove-table/remove-table.command.js';

export const removeTableResponse = z.strictObject({ id: z.uuid() });
export type RemoveTableResponse = z.infer<typeof removeTableResponse>;

export function toResponse(result: RemoveTableResult): RemoveTableResponse {
  return { id: result.id };
}
