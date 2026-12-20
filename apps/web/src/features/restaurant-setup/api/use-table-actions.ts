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
  readonly resetSave: () => void;
  readonly remove: (tableId: string, onDone: () => void) => void;
  readonly removingId: string | null;
  readonly removeError: { readonly tableId: string; readonly error: ApiError } | null;
}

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
    resetSave: () => {
      add.reset();
      update.reset();
    },
    remove: (tableId, onDone) => {
      removal.mutate({ restaurantId, tableId }, { onSuccess: onDone });
    },
    removingId: removal.isPending ? removal.variables.tableId : null,
    removeError: removal.error ? { tableId: removal.variables.tableId, error: removal.error } : null,
  };
}
