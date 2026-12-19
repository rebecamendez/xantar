import { useQueryClient } from '@tanstack/react-query';

import {
  getListMyReservationsInfiniteQueryKey,
  useCreateReservation,
} from '@/shared/api/generated/endpoints/reservations/reservations';
import type { ApiError } from '@/shared/api/problem';

import type { Confirmation, ReservationRequest } from '../model/reservation';

interface Params {
  readonly restaurantId: string;
  readonly customerId: string;
}

interface BookTable {
  readonly book: (request: ReservationRequest) => void;
  readonly isPending: boolean;
  readonly error: ApiError | null;
  readonly confirmation: Confirmation | undefined;
}

/** The only place of this feature that knows the API's shapes: the UI sees only the feature's own model. */
export function useBookTable({ restaurantId, customerId }: Params): BookTable {
  const queryClient = useQueryClient();
  const mutation = useCreateReservation<ApiError>({
    mutation: { onSuccess: () => queryClient.invalidateQueries({ queryKey: getListMyReservationsInfiniteQueryKey() }) },
  });
  const response = mutation.data;
  return {
    book: (request) => {
      mutation.mutate({ restaurantId, data: { ...request, customerId } });
    },
    isPending: mutation.isPending,
    error: mutation.error,
    confirmation:
      response?.status === 201
        ? { tableCode: response.data.tableCode, date: response.data.date, time: response.data.time }
        : undefined,
  };
}
