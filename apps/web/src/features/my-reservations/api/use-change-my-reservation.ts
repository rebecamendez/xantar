import { useQueryClient } from '@tanstack/react-query';

import {
  getListMyReservationsInfiniteQueryKey,
  useModifyReservation,
} from '@/shared/api/generated/endpoints/reservations/reservations';
import type { ApiError } from '@/shared/api/problem';

import type { MyReservation } from '../model/my-reservation';

interface Change {
  readonly partySize: number;
  readonly time: string;
}

interface ChangeReservation {
  readonly change: (reservation: Pick<MyReservation, 'id' | 'restaurantId'>, change: Change) => void;
  readonly isPending: boolean;
  readonly error: ApiError | null;
}

/** Changes the time and party size of one reservation and asks for the list again, so it shows the new table. */
export function useChangeMyReservation(onChanged: () => void): ChangeReservation {
  const queryClient = useQueryClient();
  const mutation = useModifyReservation<ApiError>({
    mutation: {
      onSuccess: async () => {
        await queryClient.invalidateQueries({ queryKey: getListMyReservationsInfiniteQueryKey() });
        onChanged();
      },
    },
  });
  return {
    change: ({ id, restaurantId }, data) => {
      mutation.mutate({ restaurantId, reservationId: id, data });
    },
    isPending: mutation.isPending,
    error: mutation.error,
  };
}
