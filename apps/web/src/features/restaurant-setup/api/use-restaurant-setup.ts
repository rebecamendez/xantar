import {
  type getRestaurantSetup,
  useGetRestaurantSetup,
} from '@/shared/api/generated/endpoints/restaurants/restaurants';
import type { ApiError } from '@/shared/api/problem';

import type { RestaurantSetup } from '../model/restaurant-setup';

interface RestaurantSetupQuery {
  readonly setup: RestaurantSetup | undefined;
  readonly error: ApiError | null;
}

export function useRestaurantSetup(restaurantId: string): RestaurantSetupQuery {
  const query = useGetRestaurantSetup<Awaited<ReturnType<typeof getRestaurantSetup>>, ApiError>(restaurantId);
  const response = query.data;
  return { setup: response?.status === 200 ? response.data : undefined, error: query.error };
}
