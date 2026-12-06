import { applyDecorators } from '@nestjs/common';
import { ApiExtraModels, ApiResponse, getSchemaPath } from '@nestjs/swagger';

import { ProblemDetailsResponse } from './problem-details.response.js';

const DESCRIPTIONS = {
  400: 'Invalid input: `errors` lists what is wrong.',
  401: 'Not signed in, or the credentials are not valid here: `code` is `auth.unauthenticated`.',
  403: 'Signed in, but not allowed: `code` is `auth.forbidden` when the role does not allow it, or a business code.',
  404: 'Something referenced does not exist.',
  409: 'Conflicts with the current state, e.g. no table is free.',
  422: 'Breaks a business rule: `code` says which one.',
} as const;

export function ApiProblemResponses(...statuses: (keyof typeof DESCRIPTIONS)[]): MethodDecorator {
  return applyDecorators(
    ApiExtraModels(ProblemDetailsResponse),
    ...statuses.map((status) =>
      ApiResponse({
        status,
        description: DESCRIPTIONS[status],
        content: { 'application/problem+json': { schema: { $ref: getSchemaPath(ProblemDetailsResponse) } } },
      }),
    ),
  );
}
