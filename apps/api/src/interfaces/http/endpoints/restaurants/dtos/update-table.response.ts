import * as z from 'zod';

import {
  TABLE_ZONES,
  type UpdateTableResult,
} from '#modules/restaurants/application/update-table/update-table.command.js';

export const updateTableResponse = z
  .object({
    id: z.string().meta({ format: 'uuid' }),
    code: z.string(),
    capacity: z.int(),
    zone: z.enum(TABLE_ZONES),
  })
  .meta({ id: 'UpdateTableResponse' });
export type UpdateTableResponse = z.infer<typeof updateTableResponse>;

export function toResponse(result: UpdateTableResult): UpdateTableResponse {
  return { id: result.id, code: result.code, capacity: result.capacity, zone: result.zone };
}
