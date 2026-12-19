import { useQueryClient } from '@tanstack/react-query';

import {
  getGetRestaurantSetupQueryKey,
  useAddShift,
  useRemoveShift,
} from '@/shared/api/generated/endpoints/restaurants/restaurants';
import type { ApiError } from '@/shared/api/problem';

import type { ShiftRequest } from '../model/restaurant-setup';

interface ShiftActions {
  readonly add: (request: ShiftRequest, onDone: () => void) => void;
  readonly isAdding: boolean;
  readonly addError: ApiError | null;
  readonly remove: (shiftId: string) => void;
  readonly removingId: string | null;
  readonly removeError: ApiError | null;
}

/** The only place of this feature that knows the shift operations of the API. */
export function useShiftActions(restaurantId: string): ShiftActions {
  const queryClient = useQueryClient();
  const refresh = (): Promise<void> =>
    queryClient.invalidateQueries({ queryKey: getGetRestaurantSetupQueryKey(restaurantId) });
  const addMutation = useAddShift<ApiError>({ mutation: { onSuccess: refresh } });
  const removeMutation = useRemoveShift<ApiError>({ mutation: { onSuccess: refresh } });
  return {
    add: (request, onDone) => {
      addMutation.mutate({ restaurantId, data: request }, { onSuccess: onDone });
    },
    isAdding: addMutation.isPending,
    addError: addMutation.error,
    remove: (shiftId) => {
      removeMutation.mutate({ restaurantId, shiftId });
    },
    removingId: removeMutation.isPending ? removeMutation.variables.shiftId : null,
    removeError: removeMutation.error,
  };
}
