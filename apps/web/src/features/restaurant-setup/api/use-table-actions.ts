import { useQueryClient } from '@tanstack/react-query';

import {
  getGetRestaurantSetupQueryKey,
  useAddTable,
  useRemoveTable,
  useUpdateTable,
} from '@/shared/api/generated/endpoints/restaurants/restaurants';
import type { ApiError } from '@/shared/api/problem';

import type { TableRequest } from '../model/restaurant-setup';

interface TableActions {
  /** Adds the table, or changes it when `tableId` is given. */
  readonly save: (request: TableRequest, tableId: string | undefined, onDone: () => void) => void;
  readonly isSaving: boolean;
  readonly saveError: ApiError | null;
  readonly remove: (tableId: string, onDone: () => void) => void;
  readonly isRemoving: boolean;
  readonly removeError: ApiError | null;
}

/** The only place of this feature that knows the table operations of the API. */
export function useTableActions(restaurantId: string): TableActions {
  const queryClient = useQueryClient();
  const refresh = (): Promise<void> =>
    queryClient.invalidateQueries({ queryKey: getGetRestaurantSetupQueryKey(restaurantId) });
  const add = useAddTable<ApiError>({ mutation: { onSuccess: refresh } });
  const update = useUpdateTable<ApiError>({ mutation: { onSuccess: refresh } });
  const removal = useRemoveTable<ApiError>({ mutation: { onSuccess: refresh } });
  return {
    save: (request, tableId, onDone) => {
      if (tableId === undefined) add.mutate({ restaurantId, data: request }, { onSuccess: onDone });
      else update.mutate({ restaurantId, tableId, data: request }, { onSuccess: onDone });
    },
    isSaving: add.isPending || update.isPending,
    saveError: add.error ?? update.error,
    remove: (tableId, onDone) => {
      removal.mutate({ restaurantId, tableId }, { onSuccess: onDone });
    },
    isRemoving: removal.isPending,
    removeError: removal.error,
  };
}
