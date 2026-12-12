import { CreateReservationBody } from '@/shared/api/generated/zod/reservations/reservations.zod';

/** The form asks for what the customer decides; the customer comes from the session and the zone is not offered yet. */
export const reservationSchema = CreateReservationBody.omit({ customerId: true, zone: true });
