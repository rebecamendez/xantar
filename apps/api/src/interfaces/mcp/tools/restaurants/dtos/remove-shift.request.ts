import * as z from 'zod';

export const removeShiftRequest = z.object({
  restaurantId: z.uuid().describe('The restaurant it is for.'),
  shiftId: z.uuid().describe('The shift to remove.'),
});
export type RemoveShiftRequest = z.infer<typeof removeShiftRequest>;
