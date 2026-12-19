import * as z from 'zod';

import { type AddTableResult, TABLE_ZONES } from '#modules/restaurants/application/add-table/add-table.command.js';

export const addTableResponse = z
  .object({
    id: z.string().meta({ format: 'uuid' }),
    code: z.string(),
    capacity: z.int(),
    zone: z.enum(TABLE_ZONES),
  })
  .meta({ id: 'AddTableResponse' });
export type AddTableResponse = z.infer<typeof addTableResponse>;

export function toResponse(result: AddTableResult): AddTableResponse {
  return { id: result.id, code: result.code, capacity: result.capacity, zone: result.zone };
}
