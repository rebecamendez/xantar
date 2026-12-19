import * as z from 'zod';

import { pageRequestShape } from '#interfaces/http/pagination/page.request.js';

// No `.meta({ id })`: Swagger only lists an inline schema as query parameters.
export const {{camel}}Request = z.strictObject({ ...pageRequestShape });
export type {{Pascal}}Request = z.infer<typeof {{camel}}Request>;
