import type { InfiniteData } from '@tanstack/react-query';

import {
  type listMyReservations,
  useListMyReservationsInfinite,
} from '@/shared/api/generated/endpoints/reservations/reservations';
import type { ApiError } from '@/shared/api/problem';

import type { MyReservation, ReservationTiming } from '../model/my-reservation';

type Page = Awaited<ReturnType<typeof listMyReservations>>;

interface MyReservations {
  readonly reservations: readonly MyReservation[] | undefined;
  readonly isPending: boolean;
  /** Why the first page failed. A later page that fails is `loadMoreError`, and keeps what is shown. */
  readonly error: ApiError | null;
  readonly hasMore: boolean;
  readonly loadMore: () => void;
  readonly isLoadingMore: boolean;
  readonly loadMoreError: ApiError | null;
  /** How many reservations the last page added after the first one, or 0. */
  readonly addedByLastPage: number;
}

/** The only place of this feature that knows the shape of the list: the UI sees only the feature's own model. */
export function useMyReservations(when: ReservationTiming): MyReservations {
  const query = useListMyReservationsInfinite<InfiniteData<Page, string | undefined>, ApiError>(
    { when },
    {
      query: {
        initialPageParam: undefined,
        getNextPageParam: (last) => (last.status === 200 ? (last.data.nextCursor ?? undefined) : undefined),
        select: (data) => data,
      },
    },
  );
  const pages = (query.data?.pages ?? []).flatMap((page) => (page.status === 200 ? [page.data.reservations] : []));
  return {
    reservations: query.data ? pages.flat() : undefined,
    isPending: query.isPending,
    error: query.isFetchNextPageError ? null : query.error,
    hasMore: query.hasNextPage,
    loadMore: () => {
      if (!query.isFetchingNextPage) void query.fetchNextPage();
    },
    isLoadingMore: query.isFetchingNextPage,
    loadMoreError: query.isFetchNextPageError ? query.error : null,
    addedByLastPage: pages.length > 1 ? (pages.at(-1)?.length ?? 0) : 0,
  };
}
