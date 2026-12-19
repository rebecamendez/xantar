import { useCheckAvailability } from '@/shared/api/generated/endpoints/reservations/reservations';
import { CheckAvailabilityQueryParams } from '@/shared/api/generated/zod/reservations/reservations.zod';

import type { Availability } from '../model/reservation';

interface Params {
  readonly restaurantId: string;
  readonly date: string;
  readonly time: string;
  readonly partySize: number;
}

const NOT_ASKED = { date: '', time: '', partySize: 0 };

/** Asks as soon as the date, the time and the party size are valid. Undefined until it has an answer. */
export function useCheckAvailabilityOf({ restaurantId, ...values }: Params): Availability | undefined {
  const params = CheckAvailabilityQueryParams.safeParse(values);
  const query = useCheckAvailability(restaurantId, params.success ? params.data : NOT_ASKED, {
    query: { enabled: params.success },
  });
  const response = query.data;
  if (!params.success || response?.status !== 200) return undefined;
  const { available, reason } = response.data;
  return available ? { available: true } : { available: false, reason: reason ?? '' };
}
