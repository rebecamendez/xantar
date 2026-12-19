import { useQueryClient } from '@tanstack/react-query';

import {
  getListDayReservationsQueryKey,
  useMarkNoShow,
} from '@/shared/api/generated/endpoints/reservations/reservations';
import type { ApiError } from '@/shared/api/problem';

interface MarkNoShow {
  readonly mark: (reservationId: string) => void;
  readonly pendingId: string | null;
  readonly error: ApiError | null;
  readonly errorId: string | null;
}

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
    pendingId: mutation.isPending ? mutation.variables.reservationId : null,
    error: mutation.error,
    errorId: mutation.error ? mutation.variables.reservationId : null,
  };
}
