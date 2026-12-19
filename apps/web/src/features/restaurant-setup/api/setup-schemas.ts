import type { z } from 'zod';

import { AddShiftBody, AddTableBody } from '@/shared/api/generated/zod/restaurants/restaurants.zod';

/** The weekday comes from the day the form opens under. A shift that closes before it opens is said in the field, before sending. */
export const shiftSchema = AddShiftBody.omit({ weekday: true }).refine((shift) => shift.closesAt > shift.opensAt, {
  path: ['closesAt'],
  error: 'invalid_hours',
});

export const tableSchema = AddTableBody;

export type ShiftFormValues = z.infer<typeof shiftSchema>;
export type TableFormValues = z.infer<typeof tableSchema>;
