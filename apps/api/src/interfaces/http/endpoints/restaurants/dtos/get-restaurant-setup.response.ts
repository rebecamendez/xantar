import * as z from 'zod';

import {
  type GetRestaurantSetupResult,
  TABLE_ZONES,
} from '#modules/restaurants/application/get-restaurant-setup/get-restaurant-setup.query.js';

export const getRestaurantSetupResponse = z
  .object({
    id: z.string().meta({ format: 'uuid' }),
    name: z.string(),
    timeZone: z.string(),
    shifts: z.array(
      z.object({
        id: z.string().meta({ format: 'uuid' }),
        weekday: z.int().min(1).max(7),
        opensAt: z.string(),
        closesAt: z.string(),
      }),
    ),
    tables: z.array(
      z.object({
        id: z.string().meta({ format: 'uuid' }),
        code: z.string(),
        capacity: z.int().min(1),
        zone: z.enum(TABLE_ZONES),
      }),
    ),
  })
  .meta({ id: 'GetRestaurantSetupResponse' });
export type GetRestaurantSetupResponse = z.infer<typeof getRestaurantSetupResponse>;

export function toResponse(result: GetRestaurantSetupResult): GetRestaurantSetupResponse {
  return {
    id: result.id,
    name: result.name,
    timeZone: result.timeZone,
    shifts: result.shifts.map(({ id, weekday, opensAt, closesAt }) => ({ id, weekday, opensAt, closesAt })),
    tables: result.tables.map(({ id, code, capacity, zone }) => ({ id, code, capacity, zone })),
  };
}
