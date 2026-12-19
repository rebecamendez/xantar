import {
  type listDayReservations,
  useListDayReservations,
} from '@/shared/api/generated/endpoints/reservations/reservations';
import type { ApiError } from '@/shared/api/problem';

import type { DayReservation } from '../model/day-reservation';

interface DayReservations {
  readonly reservations: readonly DayReservation[] | undefined;
  readonly noShowThreshold: number | undefined;
  readonly error: ApiError | null;
}

export function useDayReservations(restaurantId: string, date: string): DayReservations {
  const query = useListDayReservations<Awaited<ReturnType<typeof listDayReservations>>, ApiError>(restaurantId, {
    date,
  });
  const response = query.data;
  return {
    reservations: response?.status === 200 ? response.data.reservations : undefined,
    noShowThreshold: response?.status === 200 ? response.data.noShowThreshold : undefined,
    error: query.error,
  };
}
