import * as z from 'zod';

/** Stricter than `LOCAL_TIME_PATTERN`: the database refuses an hour like 25:99. */
const SHIFT_TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

export const addShiftRequest = z
  .strictObject({
    weekday: z.int().min(1).max(7).meta({ description: 'ISO 8601 weekday: 1 is Monday, 7 is Sunday.', example: 2 }),
    opensAt: z
      .string()
      .regex(SHIFT_TIME_PATTERN, 'must be HH:mm')
      .meta({ description: "Local time, in the restaurant's time zone.", example: '13:00' }),
    closesAt: z
      .string()
      .regex(SHIFT_TIME_PATTERN, 'must be HH:mm')
      .meta({ description: 'Local time, after it opens, the same day.', example: '16:00' }),
  })
  .meta({ id: 'AddShiftRequest' });
export type AddShiftRequest = z.infer<typeof addShiftRequest>;
