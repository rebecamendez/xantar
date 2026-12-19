import * as z from 'zod';

import { TABLE_ZONES } from '#modules/restaurants/application/add-table/add-table.command.js';

export const addTableRequest = z
  .strictObject({
    code: z
      .string()
      .trim()
      .min(1)
      .max(20)
      .meta({ description: 'Unique in the restaurant, as the staff call the table.', example: 'T1' }),
    capacity: z.int().min(1).max(1000).meta({ description: 'The most people it seats.', example: 4 }),
    zone: z.enum(TABLE_ZONES).meta({ description: 'Where it is.', example: 'dining_room' }),
  })
  .meta({ id: 'AddTableRequest' });
export type AddTableRequest = z.infer<typeof addTableRequest>;
