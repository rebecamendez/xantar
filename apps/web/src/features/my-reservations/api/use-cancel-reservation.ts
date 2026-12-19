import { useQueryClient } from '@tanstack/react-query';

import {
  getListMyReservationsInfiniteQueryKey,
  useCancelReservation,
} from '@/shared/api/generated/endpoints/reservations/reservations';
import type { ApiError } from '@/shared/api/problem';

import type { MyReservation } from '../model/my-reservation';

interface CancelReservation {
  readonly cancel: (reservation: Pick<MyReservation, 'id' | 'restaurantId'>) => void;
  /** The id of the reservation being cancelled, if any. */
  readonly pendingId: string | undefined;
  readonly error: ApiError | null;
  /** The id of the reservation the error is about. */
  readonly errorId: string | undefined;
}

/** Cancels one reservation and asks for the list again, so it shows cancelled. */
export function useCancelMyReservation(): CancelReservation {
  const queryClient = useQueryClient();
  const mutation = useCancelReservation<ApiError>({
    mutation: {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getListMyReservationsInfiniteQueryKey() }),
    },
  });
  return {
    cancel: ({ id, restaurantId }) => {
      mutation.mutate({ restaurantId, reservationId: id });
    },
    pendingId: mutation.isPending ? mutation.variables.reservationId : undefined,
    error: mutation.error,
    errorId: mutation.error ? mutation.variables.reservationId : undefined,
  };
}
