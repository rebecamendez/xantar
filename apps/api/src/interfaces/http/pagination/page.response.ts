import * as z from 'zod';

/** The `nextCursor` of every paginated list: spread it into the response's `z.object`. */
export const pageResponseShape = {
  nextCursor: z
    .string()
    .nullable()
    .meta({ description: 'Send it as `cursor` for the next page. `null` on the last page.' }),
};
