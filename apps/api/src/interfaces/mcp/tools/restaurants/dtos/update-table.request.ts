import * as z from 'zod';

import { TABLE_ZONES } from '#modules/restaurants/application/update-table/update-table.command.js';

export const updateTableRequest = z.object({
  restaurantId: z.uuid().describe('The restaurant it is for.'),
  tableId: z.uuid().describe('The table to change.'),
  code: z.string().trim().min(1).max(20).describe('Unique in the restaurant, as the staff call the table, e.g. T1.'),
  capacity: z.int().min(1).max(1000).describe('The most people it seats.'),
  zone: z.enum(TABLE_ZONES).describe('Where it is.'),
});
export type UpdateTableRequest = z.infer<typeof updateTableRequest>;
