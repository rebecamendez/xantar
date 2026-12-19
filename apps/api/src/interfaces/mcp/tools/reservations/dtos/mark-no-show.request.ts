import * as z from 'zod';

export const markNoShowRequest = z.object({
  restaurantId: z.uuid().describe('The restaurant the reservation is at.'),
  reservationId: z.uuid().describe('The reservation whose party never arrived.'),
});
export type MarkNoShowRequest = z.infer<typeof markNoShowRequest>;
