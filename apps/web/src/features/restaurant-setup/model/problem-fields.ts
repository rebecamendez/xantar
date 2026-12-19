import type { ApiError } from '@/shared/api/problem';

/** Which field of a form a refusal of the API belongs to. */
export function codeOf(error: ApiError | null): string | undefined {
  return error?.problem.code;
}

export const SHIFT_CLOSES_CODES: ReadonlySet<string> = new Set(['shift.invalid_hours', 'shift.overlaps']);
export const TABLE_CODE_CODES: ReadonlySet<string> = new Set(['table.code_taken']);
export const TABLE_CAPACITY_CODES: ReadonlySet<string> = new Set(['table.too_small_for_reservations']);

export function belongsTo(error: ApiError | null, codes: ReadonlySet<string>): boolean {
  const code = codeOf(error);
  return code !== undefined && codes.has(code);
}
