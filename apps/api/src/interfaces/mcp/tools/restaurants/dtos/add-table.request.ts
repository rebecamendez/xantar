import * as z from 'zod';

import { TABLE_ZONES } from '#modules/restaurants/application/add-table/add-table.command.js';

export const addTableRequest = z.object({
  restaurantId: z.uuid().describe('The restaurant it is for.'),

  code: z.string().trim().min(1).max(20).describe('Unique in the restaurant, as the staff call the table, e.g. T1.'),
  capacity: z.int().min(1).max(1000).describe('The most people it seats.'),
  zone: z.enum(TABLE_ZONES).describe('Where it is.'),
});
export type AddTableRequest = z.infer<typeof addTableRequest>;
