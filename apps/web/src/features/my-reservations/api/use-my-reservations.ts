import {
  type listMyReservations,
  useListMyReservations,
} from '@/shared/api/generated/endpoints/reservations/reservations';
import type { ApiError } from '@/shared/api/problem';

import type { MyReservation } from '../model/my-reservation';

interface MyReservations {
  readonly reservations: readonly MyReservation[] | undefined;
  readonly isPending: boolean;
  readonly error: ApiError | null;
}

/** The only place of this feature that knows the shape of the list: the UI sees only the feature's own model. */
export function useMyReservations(): MyReservations {
  const query = useListMyReservations<Awaited<ReturnType<typeof listMyReservations>>, ApiError>();
  const response = query.data;
  return {
    reservations: response?.status === 200 ? response.data.reservations : undefined,
    isPending: query.isPending,
    error: query.error,
  };
}
