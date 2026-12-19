import * as z from 'zod';

export const getRestaurantSetupRequest = z.object({
  restaurantId: z.uuid().describe('The restaurant it is for.'),
});
export type GetRestaurantSetupRequest = z.infer<typeof getRestaurantSetupRequest>;
