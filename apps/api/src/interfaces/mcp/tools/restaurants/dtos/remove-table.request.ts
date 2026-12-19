import * as z from 'zod';

export const removeTableRequest = z.object({
  restaurantId: z.uuid().describe('The restaurant it is for.'),
  tableId: z.uuid().describe('The table to remove.'),
});
export type RemoveTableRequest = z.infer<typeof removeTableRequest>;
