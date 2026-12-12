import { z } from 'zod';

const problemSchema = z.object({
  status: z.number(),
  code: z.string().optional(),
  errors: z.array(z.string()).optional(),
});

export interface Problem {
  readonly status: number;
  readonly code: string | undefined;
  readonly errors: readonly string[];
}

/** The API sends no text for people: only `status` and a stable `code`. The messages live in the web. */
export class ApiError extends Error {
  constructor(public readonly problem: Problem) {
    super(`API error ${String(problem.status)}${problem.code ? ` ${problem.code}` : ''}`);
  }
}

export function toProblem(body: unknown, status: number): Problem {
  const parsed = problemSchema.safeParse(body);
  return parsed.success
    ? { status, code: parsed.data.code, errors: parsed.data.errors ?? [] }
    : { status, code: undefined, errors: [] };
}
