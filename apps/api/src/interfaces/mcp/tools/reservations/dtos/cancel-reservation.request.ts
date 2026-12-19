import * as z from 'zod';

export const cancelReservationRequest = z.object({
  restaurantId: z.uuid().describe('The restaurant the reservation is at.'),
  reservationId: z.uuid().describe('The reservation to cancel.'),
});
export type CancelReservationRequest = z.infer<typeof cancelReservationRequest>;
