import * as z from 'zod';

import type { {{Pascal}}Result } from '../../../../../modules/{{module}}/application/{{kebab}}/{{kebab}}.{{kind}}.js';

export const {{camel}}Response = z.strictObject({ id: z.uuid() });
export type {{Pascal}}Response = z.infer<typeof {{camel}}Response>;

export function toResponse(result: {{Pascal}}Result): {{Pascal}}Response {
  return { id: result.id };
}
