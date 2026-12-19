import * as z from 'zod';

import { DEFAULT_PAGE_LIMIT, MAX_PAGE_LIMIT } from '#shared/domain/page.js';

/** The `limit` and `cursor` of every paginated list: spread it into the request's `z.strictObject`. */
export const pageRequestShape = {
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(MAX_PAGE_LIMIT)
    .default(DEFAULT_PAGE_LIMIT)
    .meta({ description: 'How many items a page holds.' }),
  cursor: z
    .string()
    .min(1)
    .optional()
    .meta({ description: "The previous page's `nextCursor`. Leave it out for the first page." }),
};
