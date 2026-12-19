import * as z from 'zod';

import {
  type CheckAvailabilityResult,
  UNAVAILABLE_REASONS,
} from '../../../../../modules/reservations/application/check-availability/check-availability.query.js';

export const checkAvailabilityResponse = z.strictObject({
  available: z.boolean().describe('Whether a table is free for the party then.'),
  reason: z
    .enum(UNAVAILABLE_REASONS)
    .optional()
    .describe('Why not, when it is not available: the `code` creating the reservation would refuse with.'),
});
export type CheckAvailabilityResponse = z.infer<typeof checkAvailabilityResponse>;

export function toResponse(result: CheckAvailabilityResult): CheckAvailabilityResponse {
  return result.available ? { available: true } : { available: false, reason: result.reason };
}
