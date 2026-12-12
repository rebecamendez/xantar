import * as z from 'zod';

export const {{camel}}Request = z.object({
  restaurantId: z.uuid().describe('The restaurant it is for.'),
});
export type {{Pascal}}Request = z.infer<typeof {{camel}}Request>;
