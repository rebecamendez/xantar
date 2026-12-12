import * as z from 'zod';

export const {{camel}}Request = z.strictObject({}).meta({ id: '{{Pascal}}Request' });
export type {{Pascal}}Request = z.infer<typeof {{camel}}Request>;
