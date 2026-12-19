import { useQueries } from '@tanstack/react-query';

import { getCheckAvailabilityQueryOptions } from '@/shared/api/generated/endpoints/reservations/reservations';
import type { ApiError } from '@/shared/api/problem';

import type { MyReservation } from '../model/my-reservation';

/** Leaves the reservation itself out, so its own table does not count as taken. */
export function useAvailabilityForChange(
  reservation: Pick<MyReservation, 'id' | 'restaurantId' | 'date'>,
  times: readonly string[],
  partySize: number,
): ReadonlyMap<string, boolean | undefined> {
  const { id, restaurantId, date } = reservation;
  const results = useQueries({
    queries: times.map((time) =>
      getCheckAvailabilityQueryOptions<boolean | undefined, ApiError>(
        restaurantId,
        { date, time, partySize, ignoreReservationId: id },
        {
          query: {
            select: (response) => (response.status === 200 ? response.data.available : undefined),
          },
        },
      ),
    ),
  });
  return new Map(times.map((time, i) => [time, results[i]?.data]));
}
