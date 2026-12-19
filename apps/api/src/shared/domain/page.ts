import { InvalidCursorError } from './page.errors.js';

export const DEFAULT_PAGE_LIMIT = 20;
export const MAX_PAGE_LIMIT = 50;

/** Where the next page starts: after this sort key and id. */
export interface PageCursor {
  readonly start: Temporal.Instant;
  readonly id: string;
}

export interface Page<T> {
  readonly items: readonly T[];
  /** `null` on the last page. */
  readonly next: PageCursor | null;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Opaque to clients: they only send back what they received. */
export function encodeCursor(cursor: PageCursor): string {
  return Buffer.from(JSON.stringify({ s: cursor.start.toString(), i: cursor.id })).toString('base64url');
}

export function decodeCursor(raw: string): PageCursor {
  try {
    const parsed: unknown = JSON.parse(Buffer.from(raw, 'base64url').toString('utf8'));
    const { s, i } = (typeof parsed === 'object' && parsed !== null ? parsed : {}) as { s?: unknown; i?: unknown };
    if (typeof s !== 'string' || typeof i !== 'string' || !UUID.test(i)) throw new InvalidCursorError();
    return { start: Temporal.Instant.from(s), id: i };
  } catch {
    throw new InvalidCursorError();
  }
}
