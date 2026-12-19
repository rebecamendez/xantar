import * as z from 'zod';

import type { RemoveTableResult } from '#modules/restaurants/application/remove-table/remove-table.command.js';

export const removeTableResponse = z
  .object({ id: z.string().meta({ format: 'uuid' }) })
  .meta({ id: 'RemoveTableResponse' });
export type RemoveTableResponse = z.infer<typeof removeTableResponse>;

export function toResponse(result: RemoveTableResult): RemoveTableResponse {
  return { id: result.id };
}
