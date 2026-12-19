import * as z from 'zod';

{{pageResponseImport}}import type { {{Pascal}}Result } from '#modules/{{module}}/application/{{kebab}}/{{kebab}}.{{kind}}.js';

export const {{camel}}Response = z.object({ id: z.string().meta({ format: 'uuid' }){{pageResponseSpread}} }).meta({ id: '{{Pascal}}Response' });
export type {{Pascal}}Response = z.infer<typeof {{camel}}Response>;

export function toResponse(result: {{Pascal}}Result): {{Pascal}}Response {
  return { id: result.id{{pageResponseMap}} };
}
