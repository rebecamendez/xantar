import { useQueryClient } from '@tanstack/react-query';

import {
  getListDayReservationsQueryKey,
  useMarkNoShow,
} from '@/shared/api/generated/endpoints/reservations/reservations';
import type { ApiError } from '@/shared/api/problem';

interface MarkNoShow {
  readonly mark: (reservationId: string) => void;
  /** The id of the reservation being marked, if any. */
  readonly pendingId: string | undefined;
  readonly error: ApiError | null;
  /** The id of the reservation the error is about. */
  readonly errorId: string | undefined;
}

/** Marks one reservation and asks for the day again, so it shows as a no-show. */
export function useMarkReservationNoShow(restaurantId: string): MarkNoShow {
  const queryClient = useQueryClient();
  const mutation = useMarkNoShow<ApiError>({
    mutation: {
      onSuccess: () =>
        queryClient.invalidateQueries({ queryKey: getListDayReservationsQueryKey(restaurantId).slice(0, 1) }),
    },
  });
  return {
    mark: (reservationId) => {
      mutation.mutate({ restaurantId, reservationId });
    },
    pendingId: mutation.isPending ? mutation.variables.reservationId : undefined,
    error: mutation.error,
    errorId: mutation.error ? mutation.variables.reservationId : undefined,
  };
}
